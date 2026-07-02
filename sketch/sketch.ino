/*
  KHOA CUA THONG MINH - FaceID + Ma + The + RTC + Buzzer
  Board   : Arduino UNO (mo phong Wokwi / phan cung that)
  De tai  : Bai tap lon He nhung

  CAC PHUONG THUC MO KHOA:
    1. Khuon mat : may tinh (Python) nhan dien -> gui "F:<ten>\n" qua Serial
    2. Ma PIN    : nhap tren keypad 4x4 ('#' = xac nhan, '*' = xoa)
    3. The RFID  : quet the RC522, so UID voi danh sach trong EEPROM

  PHIM CHUC NANG:
    A = mo cua tu ben trong (EXIT)
    B = doi mat khau (cu -> moi >=4 so -> nhap lai)
    C = quan tri the RFID  (1 = them, 2 = xoa, 9 = xoa het, * = thoat)
    D = chuong cua (buzzer keu, gui LOG:DOORBELL)

  GIAO THUC SERIAL:
    PC  -> UNO : "F\n" hoac "F:<ten>\n"  (mo khoa, kem ten hien tren LCD)
    UNO -> PC  : LOG:UNLOCK:<src>[:ten], LOG:DENY:<src>, LOG:UID:<uid>,
                 LOG:UIDADD:<uid>, LOG:UIDDEL:<uid>, LOG:UIDCLEAR,
                 LOG:LOCKOUT, LOG:PINCHANGED, LOG:DOORBELL,
                 dong thoi gian dau moi log: TIME:YYYY-MM-DD HH:MM:SS

  THU VIEN: MFRC522, LiquidCrystal I2C, Keypad, Servo, RTClib (DS1307), Wire, SPI, EEPROM
*/

#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Servo.h>
#include <Keypad.h>
#include <EEPROM.h>
#include <RTClib.h>

// ---------- Chan ket noi ----------
#define RST_PIN   9
#define SS_PIN    10        // SDA cua RC522
#define SERVO_PIN A1
#define LED_PIN   A2        // LED trang thai (xanh)
#define BUZZER    A3        // Buzzer (thay cho LED do - UNO het chan)

MFRC522 rfid(SS_PIN, RST_PIN);
LiquidCrystal_I2C lcd(0x27, 16, 2);
Servo lockServo;
RTC_DS1307 rtc;
bool rtcOK = false;

// ---------- Keypad 4x4 ----------
const byte ROWS = 4, COLS = 4;
char keys[ROWS][COLS] = {
  {'1','2','3','A'},
  {'4','5','6','B'},
  {'7','8','9','C'},
  {'*','0','#','D'}
};
byte rowPins[ROWS] = {2, 3, 4, 5};
byte colPins[COLS] = {6, 7, 8, A0};
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

// ---------- Cau hinh ----------
String correctPIN = "1234";              // PIN mac dinh lan dau
const uint8_t PIN_MIN_LEN = 4;
const uint8_t PIN_MAX_LEN = 8;
const int LOCK_ANGLE   = 0;
const int UNLOCK_ANGLE = 90;

// ---------- EEPROM layout ----------
// [0]   MAGIC = 0x42 (PIN da khoi tao)
// [1]   PIN length
// [2..9] PIN chars (toi da 8)
// [10]  MAGIC_UID = 0x55 (UID list da khoi tao)
// [11]  so luong UID dang luu (0..MAX_UIDS)
// [12...] cac UID, moi UID 4 byte
const uint8_t EE_MAGIC_PIN = 0;
const uint8_t EE_PIN_LEN   = 1;
const uint8_t EE_PIN_BUF   = 2;
const uint8_t EE_MAGIC_UID = 10;
const uint8_t EE_UID_CNT   = 11;
const uint8_t EE_UID_BUF   = 12;
const uint8_t MAGIC_PIN_V  = 0x42;
const uint8_t MAGIC_UID_V  = 0x55;
const uint8_t UID_LEN      = 4;
const uint8_t MAX_UIDS     = 8;

// ---------- Trang thai ----------
String inputPIN = "";
int wrongAttempts = 0;
String lastEvent = "";
String lastTime  = "";
unsigned long lastIdleSwitch = 0;
bool idleShowEvent = false;

// ---------- Forward decl ----------
void showIdle();
void unlockDoor(const String &method, const String &who);
void lockDoor();
void denyAccess(const String &method);
void handleKeypad();
void handleRFID();
void handleSerial();
void changePassword();
void uidAdminMenu();
void doorbell();
bool readDigits(const char* prompt, String &out, uint8_t maxLen);
String readUIDOnce(uint16_t timeoutMs);
void savePIN(const String &pin);
void loadPIN();
uint8_t getUIDCount();
void readUIDAt(uint8_t idx, byte *out);
bool uidExists(const byte *uid);
bool addUID(const byte *uid);
bool removeUID(const byte *uid);
void clearAllUIDs();
String uidBytesToStr(const byte *uid);
void parseUIDStr(const String &s, byte *out);
void beepOK();
void beepDeny();
void beepLockout();
void beepDoorbell();
void beepClick();
String nowStr();
void logTime();

// =====================================================
void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();
  Wire.begin();
  lcd.init();
  lcd.backlight();
  lockServo.attach(SERVO_PIN);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER, OUTPUT);

  rtcOK = rtc.begin();
  if (rtcOK) {
    // Luon adjust lan dau de dam bao dong ho chay (Wokwi khoi tao DS1307 o trang thai halted)
    rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));
  }
  Serial.print("TIME:INIT rtc="); Serial.println(rtcOK ? "OK" : "FAIL");

  loadPIN();
  if (EEPROM.read(EE_MAGIC_UID) != MAGIC_UID_V) {
    EEPROM.update(EE_MAGIC_UID, MAGIC_UID_V);
    EEPROM.update(EE_UID_CNT, 0);
  }

  lockDoor();
  Serial.println("READY");
  showIdle();
}

void loop() {
  handleSerial();
  handleKeypad();
  handleRFID();

  // Doi man hinh idle moi 3 giay neu co lich su
  if (lastEvent.length() && millis() - lastIdleSwitch > 3000) {
    idleShowEvent = !idleShowEvent;
    lastIdleSwitch = millis();
    showIdle();
  }
}

// ---------- LCD idle ----------
void showIdle() {
  lcd.clear();
  if (idleShowEvent && lastEvent.length()) {
    lcd.setCursor(0, 0); lcd.print("Lan cuoi:");
    lcd.setCursor(0, 1); lcd.print(lastTime); lcd.print(' '); lcd.print(lastEvent);
  } else {
    lcd.setCursor(0, 0); lcd.print("SMART DOOR LOCK");
    lcd.setCursor(0, 1); lcd.print("Face/Card/Code");
  }
}

// ---------- Time helpers ----------
String nowStr() {
  if (rtcOK) {
    DateTime n = rtc.now();
    // Neu RTC tra ve gia tri hop le (nam >= 2020)
    if (n.year() >= 2020) {
      char buf[20];
      snprintf(buf, sizeof(buf), "%04d-%02d-%02d %02d:%02d:%02d",
               n.year(), n.month(), n.day(), n.hour(), n.minute(), n.second());
      return String(buf);
    }
  }
  // Fallback: uptime (giay tu khi bat may) - vd "uptime 42s"
  char buf[20];
  snprintf(buf, sizeof(buf), "uptime %lus", millis() / 1000);
  return String(buf);
}
String nowHM() {
  if (rtcOK) {
    DateTime n = rtc.now();
    if (n.year() >= 2020) {
      char buf[6];
      snprintf(buf, sizeof(buf), "%02d:%02d", n.hour(), n.minute());
      return String(buf);
    }
  }
  // Fallback: phut:giay tu khi bat may
  unsigned long s = millis() / 1000;
  char buf[6];
  snprintf(buf, sizeof(buf), "%02lu:%02lu", (s / 60) % 100, s % 60);
  return String(buf);
}
void logTime() {
  Serial.print("TIME:"); Serial.println(nowStr());
}

// ---------- Buzzer ----------
void beepOK()       { tone(BUZZER, 2000, 120); delay(140); }
void beepDeny()     { tone(BUZZER, 400,  600); delay(620); }
void beepLockout()  { for (int i=0;i<5;i++){ tone(BUZZER, 1500, 150); delay(170); noTone(BUZZER); delay(80);} }
void beepDoorbell() { tone(BUZZER, 1200, 250); delay(280); tone(BUZZER, 900, 350); delay(380); }
void beepClick()    { tone(BUZZER, 3000, 25);  delay(30); }

// ---------- FaceID qua Serial: "F\n" hoac "F:<ten>\n" ----------
void handleSerial() {
  static String buf = "";
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n' || c == '\r') {
      if (buf.length() && (buf[0] == 'F' || buf[0] == 'f')) {
        String who = "";
        int colon = buf.indexOf(':');
        if (colon >= 0) who = buf.substring(colon + 1);
        who.trim();
        unlockDoor("FACE", who);
      }
      buf = "";
    } else if (buf.length() < 24) {
      buf += c;
    }
  }
}

// ---------- Keypad ----------
void handleKeypad() {
  char key = keypad.getKey();
  if (!key) return;
  beepClick();

  if (key == '#') {
    if (inputPIN == correctPIN) unlockDoor("CODE", "");
    else denyAccess("CODE");
    inputPIN = "";
  } else if (key == '*') {
    inputPIN = "";
    lcd.clear(); lcd.setCursor(0,0); lcd.print("Nhap ma:");
  } else if (key == 'A') {
    unlockDoor("EXIT", "");
  } else if (key == 'B') {
    inputPIN = ""; changePassword();
  } else if (key == 'C') {
    inputPIN = ""; uidAdminMenu();
  } else if (key == 'D') {
    inputPIN = ""; doorbell();
  } else if (key >= '0' && key <= '9') {
    if (inputPIN.length() < PIN_MAX_LEN) inputPIN += key;
    lcd.clear();
    lcd.setCursor(0,0); lcd.print("Nhap ma:");
    lcd.setCursor(0,1);
    for (uint8_t i = 0; i < inputPIN.length(); i++) lcd.print('*');
  }
}

// ---------- The RFID ----------
void handleRFID() {
  if (!rfid.PICC_IsNewCardPresent()) return;
  if (!rfid.PICC_ReadCardSerial()) return;

  byte uid[UID_LEN] = {0};
  uint8_t n = rfid.uid.size < UID_LEN ? rfid.uid.size : UID_LEN;
  for (uint8_t i = 0; i < n; i++) uid[i] = rfid.uid.uidByte[i];

  logTime();
  Serial.print("LOG:UID:"); Serial.println(uidBytesToStr(uid));

  if (uidExists(uid)) unlockDoor("CARD", "");
  else                denyAccess("CARD");

  rfid.PICC_HaltA();
}

// ---------- Mo / Khoa ----------
void unlockDoor(const String &method, const String &who) {
  logTime();
  Serial.print("LOG:UNLOCK:"); Serial.print(method);
  if (who.length()) { Serial.print(':'); Serial.print(who); }
  Serial.println();

  wrongAttempts = 0;
  digitalWrite(LED_PIN, HIGH);
  beepOK();
  lockServo.write(UNLOCK_ANGLE);
  lcd.clear();
  lcd.setCursor(0,0); lcd.print("MO CUA - OK");
  lcd.setCursor(0,1);
  if (who.length()) { lcd.print(who); }
  else              { lcd.print(method); }

  lastEvent = who.length() ? (method + ":" + who) : method;
  lastTime  = nowHM();

  delay(3000);
  lockDoor();
  idleShowEvent = true; lastIdleSwitch = millis();
  showIdle();
}

void lockDoor() {
  lockServo.write(LOCK_ANGLE);
  digitalWrite(LED_PIN, LOW);
}

void denyAccess(const String &method) {
  logTime();
  Serial.print("LOG:DENY:"); Serial.println(method);
  wrongAttempts++;
  lcd.clear();
  lcd.setCursor(0,0); lcd.print("TU CHOI!");
  lcd.setCursor(0,1); lcd.print(method);
  beepDeny();

  if (wrongAttempts >= 3) {
    lcd.clear(); lcd.setCursor(0,0); lcd.print("KHOA 5 giay!");
    logTime(); Serial.println("LOG:LOCKOUT");
    beepLockout();
    delay(5000);
    wrongAttempts = 0;
  }
  delay(600);
  showIdle();
}

// ---------- Chuong cua ----------
void doorbell() {
  logTime();
  Serial.println("LOG:DOORBELL");
  lcd.clear();
  lcd.setCursor(0,0); lcd.print("Chuong cua...");
  beepDoorbell();
  delay(400);
  showIdle();
}

// ---------- Doc chuoi so tu keypad ----------
bool readDigits(const char* prompt, String &out, uint8_t maxLen) {
  out = "";
  lcd.clear();
  lcd.setCursor(0, 0); lcd.print(prompt);
  lcd.setCursor(0, 1);
  unsigned long start = millis();
  while (millis() - start < 15000) {
    char k = keypad.getKey();
    if (!k) continue;
    beepClick();
    start = millis();
    if (k == '#') return true;
    if (k == '*') {
      if (out.length() == 0) return false;
      out = "";
      lcd.setCursor(0, 1); lcd.print("                ");
      lcd.setCursor(0, 1);
    } else if (k >= '0' && k <= '9') {
      if (out.length() < maxLen) { out += k; lcd.print('*'); }
    }
  }
  return false;
}

// ---------- Doi mat khau ----------
void flashMsg(const char* l1, const char* l2) {
  lcd.clear();
  lcd.setCursor(0,0); lcd.print(l1);
  lcd.setCursor(0,1); lcd.print(l2);
  delay(1500);
  showIdle();
}

void changePassword() {
  String oldPin, newPin, confirmPin;
  if (!readDigits("Nhap ma cu:", oldPin, PIN_MAX_LEN)) { flashMsg("Da huy", ""); return; }
  if (oldPin != correctPIN) { denyAccess("CHANGE"); return; }
  if (!readDigits("Ma moi(>=4):", newPin, PIN_MAX_LEN)) { flashMsg("Da huy", ""); return; }
  if (newPin.length() < PIN_MIN_LEN) { flashMsg("Ma qua ngan!", ">= 4 so"); return; }
  if (!readDigits("Nhap lai:", confirmPin, PIN_MAX_LEN)) { flashMsg("Da huy", ""); return; }
  if (newPin != confirmPin) { flashMsg("Khong khop!", "Thu lai"); return; }
  correctPIN = newPin;
  savePIN(newPin);
  logTime(); Serial.println("LOG:PINCHANGED");
  beepOK();
  flashMsg("Doi ma OK!", "");
}

// ---------- UID Admin (phim C) ----------
// Yeu cau xac thuc bang ma PIN cu truoc khi vao
String waitOneKey(const char* l1, const char* l2, uint16_t timeoutMs) {
  lcd.clear();
  lcd.setCursor(0,0); lcd.print(l1);
  lcd.setCursor(0,1); lcd.print(l2);
  unsigned long t0 = millis();
  while (millis() - t0 < timeoutMs) {
    char k = keypad.getKey();
    if (k) { beepClick(); return String(k); }
  }
  return "";
}

String readUIDOnce(uint16_t timeoutMs) {
  unsigned long t0 = millis();
  while (millis() - t0 < timeoutMs) {
    if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {
      byte uid[UID_LEN] = {0};
      uint8_t n = rfid.uid.size < UID_LEN ? rfid.uid.size : UID_LEN;
      for (uint8_t i = 0; i < n; i++) uid[i] = rfid.uid.uidByte[i];
      rfid.PICC_HaltA();
      return uidBytesToStr(uid);
    }
    char k = keypad.getKey();
    if (k == '*') { beepClick(); return "CANCEL"; }
  }
  return "";
}

void uidAdminMenu() {
  String pin;
  if (!readDigits("Quan tri the:", pin, PIN_MAX_LEN)) { flashMsg("Da huy", ""); return; }
  if (pin != correctPIN) { denyAccess("ADMIN"); return; }

  while (true) {
    char cnt = '0' + getUIDCount();
    String l2 = String("So the:") + cnt + " *=out";
    String k = waitOneKey("1=Them 2=Xoa", l2.c_str(), 15000);
    if (k.length() == 0 || k == "*") { flashMsg("Thoat admin", ""); return; }

    if (k == "1") {
      lcd.clear(); lcd.setCursor(0,0); lcd.print("Quet the moi");
      lcd.setCursor(0,1); lcd.print("*=huy");
      String su = readUIDOnce(15000);
      if (su.length() == 0 || su == "CANCEL") { flashMsg("Da huy", ""); continue; }
      byte uid[UID_LEN]; parseUIDStr(su, uid);
      if (uidExists(uid))      flashMsg("Da co the!", su.c_str());
      else if (addUID(uid))   { logTime(); Serial.print("LOG:UIDADD:"); Serial.println(su); beepOK(); flashMsg("Da them the", su.c_str()); }
      else                     flashMsg("Day danh sach", "");
    } else if (k == "2") {
      lcd.clear(); lcd.setCursor(0,0); lcd.print("Quet the can xoa");
      lcd.setCursor(0,1); lcd.print("*=huy");
      String su = readUIDOnce(15000);
      if (su.length() == 0 || su == "CANCEL") { flashMsg("Da huy", ""); continue; }
      byte uid[UID_LEN]; parseUIDStr(su, uid);
      if (removeUID(uid)) { logTime(); Serial.print("LOG:UIDDEL:"); Serial.println(su); beepOK(); flashMsg("Da xoa the", su.c_str()); }
      else                  flashMsg("The chua dang ky", "");
    } else if (k == "9") {
      String c = waitOneKey("Xoa HET? 1=Yes", "*=Khong", 8000);
      if (c == "1") { clearAllUIDs(); logTime(); Serial.println("LOG:UIDCLEAR"); flashMsg("Da xoa het", ""); }
      else            flashMsg("Da huy", "");
    }
  }
}

// ---------- EEPROM helpers - PIN ----------
void savePIN(const String &pin) {
  EEPROM.update(EE_MAGIC_PIN, MAGIC_PIN_V);
  EEPROM.update(EE_PIN_LEN, pin.length());
  for (uint8_t i = 0; i < pin.length(); i++)
    EEPROM.update(EE_PIN_BUF + i, pin[i]);
}
void loadPIN() {
  if (EEPROM.read(EE_MAGIC_PIN) != MAGIC_PIN_V) { savePIN(correctPIN); return; }
  uint8_t len = EEPROM.read(EE_PIN_LEN);
  if (len < PIN_MIN_LEN || len > PIN_MAX_LEN) { savePIN(correctPIN); return; }
  String p = "";
  for (uint8_t i = 0; i < len; i++) p += (char)EEPROM.read(EE_PIN_BUF + i);
  correctPIN = p;
}

// ---------- EEPROM helpers - UID ----------
uint8_t getUIDCount() {
  uint8_t n = EEPROM.read(EE_UID_CNT);
  return n > MAX_UIDS ? 0 : n;
}
void readUIDAt(uint8_t idx, byte *out) {
  for (uint8_t i = 0; i < UID_LEN; i++)
    out[i] = EEPROM.read(EE_UID_BUF + idx * UID_LEN + i);
}
bool uidEqual(const byte *a, const byte *b) {
  for (uint8_t i = 0; i < UID_LEN; i++) if (a[i] != b[i]) return false;
  return true;
}
bool uidExists(const byte *uid) {
  uint8_t n = getUIDCount();
  byte tmp[UID_LEN];
  for (uint8_t i = 0; i < n; i++) {
    readUIDAt(i, tmp);
    if (uidEqual(tmp, uid)) return true;
  }
  return false;
}
bool addUID(const byte *uid) {
  uint8_t n = getUIDCount();
  if (n >= MAX_UIDS) return false;
  for (uint8_t i = 0; i < UID_LEN; i++)
    EEPROM.update(EE_UID_BUF + n * UID_LEN + i, uid[i]);
  EEPROM.update(EE_UID_CNT, n + 1);
  return true;
}
bool removeUID(const byte *uid) {
  uint8_t n = getUIDCount();
  byte tmp[UID_LEN];
  for (uint8_t i = 0; i < n; i++) {
    readUIDAt(i, tmp);
    if (uidEqual(tmp, uid)) {
      // doi cho voi cuoi cung, giam dem
      byte last[UID_LEN]; readUIDAt(n - 1, last);
      for (uint8_t j = 0; j < UID_LEN; j++)
        EEPROM.update(EE_UID_BUF + i * UID_LEN + j, last[j]);
      EEPROM.update(EE_UID_CNT, n - 1);
      return true;
    }
  }
  return false;
}
void clearAllUIDs() { EEPROM.update(EE_UID_CNT, 0); }

// ---------- UID format helpers ----------
String uidBytesToStr(const byte *uid) {
  String s = "";
  for (uint8_t i = 0; i < UID_LEN; i++) {
    if (uid[i] < 0x10) s += '0';
    s += String(uid[i], HEX);
    if (i < UID_LEN - 1) s += ' ';
  }
  s.toUpperCase();
  return s;
}
void parseUIDStr(const String &s, byte *out) {
  // dang "0A 1B 2C 3D" -> 4 byte
  for (uint8_t i = 0; i < UID_LEN; i++) out[i] = 0;
  uint8_t idx = 0;
  String t = "";
  for (uint16_t i = 0; i <= s.length() && idx < UID_LEN; i++) {
    char c = (i == s.length()) ? ' ' : s[i];
    if (c == ' ') {
      if (t.length()) { out[idx++] = (byte) strtol(t.c_str(), NULL, 16); t = ""; }
    } else t += c;
  }
}

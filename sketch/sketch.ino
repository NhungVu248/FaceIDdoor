/*
  KHOA CUA THONG MINH - FaceID + Ma + The
  Board   : Arduino UNO (mo phong Wokwi / phan cung that)
  De tai  : Bai tap lon He nhung

  3 phuong thuc mo khoa:
    1. Khuon mat : may tinh (Python) nhan dien -> gui ky tu 'F' qua Serial
    2. Ma PIN    : nhap tren keypad 4x4 ('#' = xac nhan, '*' = xoa, 'A' = mo tu trong)
    3. The RFID  : quet the RC522, so UID voi danh sach cho phep

  Doi mat khau: bam 'B' -> nhap ma cu -> nhap ma moi (>=4 so) -> nhap lai.
                Ma moi luu vao EEPROM nen KHONG mat khi tat nguon/reset.

  Giao thuc Serial:
    PC  -> UNO : 'F'        (khuon mat hop le -> mo khoa)
    UNO -> PC  : LOG:...    (ghi nhat ky cho may tinh)

  Thu vien can them trong Wokwi Library Manager / Arduino IDE:
    MFRC522, LiquidCrystal I2C, Keypad, Servo
*/

#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Servo.h>
#include <Keypad.h>
#include <EEPROM.h>

// ---------- Chan ket noi ----------
#define RST_PIN   9
#define SS_PIN    10        // SDA cua RC522
#define SERVO_PIN A1
#define LED_GREEN A2
#define LED_RED   A3

MFRC522 rfid(SS_PIN, RST_PIN);
LiquidCrystal_I2C lcd(0x27, 16, 2);   // dia chi I2C mac dinh 0x27
Servo lockServo;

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

// ---------- Cau hinh bao mat (DOI TAI DAY) ----------
String correctPIN  = "1234";                 // ma PIN mac dinh (lan dau, sau do lay tu EEPROM)
String allowedUID[] = { "01 02 03 04" };     // UID the cho phep (xem LOG:UID de lay UID that)
const int allowedCount = 1;

// ---------- Luu PIN vao EEPROM (khong mat khi reset) ----------
const uint8_t EE_MAGIC_ADDR = 0;   // o danh dau da khoi tao
const uint8_t EE_LEN_ADDR   = 1;   // o luu do dai PIN
const uint8_t EE_PIN_ADDR   = 2;   // bat dau luu cac ky tu PIN
const uint8_t EE_MAGIC      = 0x42;
const uint8_t PIN_MIN_LEN   = 4;
const uint8_t PIN_MAX_LEN   = 8;

// ---------- Trang thai ----------
String inputPIN = "";
int wrongAttempts = 0;
const int LOCK_ANGLE   = 0;     // goc servo khi KHOA
const int UNLOCK_ANGLE = 90;    // goc servo khi MO

void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();
  Wire.begin();
  lcd.init();
  lcd.backlight();
  lockServo.attach(SERVO_PIN);
  pinMode(LED_GREEN, OUTPUT);
  pinMode(LED_RED, OUTPUT);

  loadPIN();                  // nap PIN da luu trong EEPROM (neu co)
  lockDoor();                 // mac dinh khoa
  Serial.println("READY");
  showIdle();
}

// ---------- EEPROM: luu / nap PIN ----------
void savePIN(const String &pin) {
  EEPROM.update(EE_MAGIC_ADDR, EE_MAGIC);
  EEPROM.update(EE_LEN_ADDR, pin.length());
  for (uint8_t i = 0; i < pin.length(); i++)
    EEPROM.update(EE_PIN_ADDR + i, pin[i]);
}

void loadPIN() {
  if (EEPROM.read(EE_MAGIC_ADDR) != EE_MAGIC) {   // lan dau chay -> ghi mac dinh
    savePIN(correctPIN);
    return;
  }
  uint8_t len = EEPROM.read(EE_LEN_ADDR);
  if (len < PIN_MIN_LEN || len > PIN_MAX_LEN) {   // du lieu hong -> tra ve mac dinh
    savePIN(correctPIN);
    return;
  }
  String p = "";
  for (uint8_t i = 0; i < len; i++) p += (char)EEPROM.read(EE_PIN_ADDR + i);
  correctPIN = p;
}

void loop() {
  handleSerial();   // FaceID tu PC
  handleKeypad();   // ma PIN
  handleRFID();     // the
}

// ---------- Man hinh cho ----------
void showIdle() {
  lcd.clear();
  lcd.setCursor(0, 0); lcd.print("SMART DOOR LOCK");
  lcd.setCursor(0, 1); lcd.print("Face/Card/Code");
}

// ---------- FaceID qua Serial ----------
void handleSerial() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c == 'F') unlockDoor("FACE");
  }
}

// ---------- Ma PIN ----------
void handleKeypad() {
  char key = keypad.getKey();
  if (!key) return;

  if (key == '#') {                       // xac nhan
    if (inputPIN == correctPIN) unlockDoor("CODE");
    else denyAccess("CODE");
    inputPIN = "";
  } else if (key == '*') {                // xoa
    inputPIN = "";
    lcd.clear(); lcd.setCursor(0,0); lcd.print("Nhap ma:");
  } else if (key == 'A') {                // nut mo tu ben trong
    unlockDoor("EXIT");
  } else if (key == 'B') {                // doi mat khau
    inputPIN = "";
    changePassword();
  } else if (key >= '0' && key <= '9') {  // chi nhan chu so vao PIN
    if (inputPIN.length() < PIN_MAX_LEN) inputPIN += key;
    lcd.clear();
    lcd.setCursor(0,0); lcd.print("Nhap ma:");
    lcd.setCursor(0,1);
    for (uint8_t i = 0; i < inputPIN.length(); i++) lcd.print('*');
  }
}

// ---------- Doi mat khau (bam 'B') ----------
// Doc 1 chuoi so tu keypad: '#' = xong (return true), '*' khi rong = huy (false),
// qua 15s khong bam = huy (false). Hien dau '*' tren dong 2.
bool readDigits(const char* prompt, String &out) {
  out = "";
  lcd.clear();
  lcd.setCursor(0, 0); lcd.print(prompt);
  lcd.setCursor(0, 1);
  unsigned long start = millis();
  while (millis() - start < 15000) {
    char k = keypad.getKey();
    if (!k) continue;
    start = millis();                               // co thao tac -> gia han
    if (k == '#') return true;
    if (k == '*') {
      if (out.length() == 0) return false;          // bam '*' khi rong = huy
      out = "";
      lcd.setCursor(0, 1); lcd.print("                ");
      lcd.setCursor(0, 1);
    } else if (k >= '0' && k <= '9') {
      if (out.length() < PIN_MAX_LEN) { out += k; lcd.print('*'); }
    }
  }
  return false;                                     // het gio = huy
}

void flashMsg(const char* line1, const char* line2) {
  lcd.clear();
  lcd.setCursor(0, 0); lcd.print(line1);
  lcd.setCursor(0, 1); lcd.print(line2);
  delay(1500);
  showIdle();
}

void changePassword() {
  String oldPin, newPin, confirmPin;

  if (!readDigits("Nhap ma cu:", oldPin)) { flashMsg("Da huy", ""); return; }
  if (oldPin != correctPIN) { denyAccess("CHANGE"); return; }

  if (!readDigits("Ma moi(>=4):", newPin)) { flashMsg("Da huy", ""); return; }
  if (newPin.length() < PIN_MIN_LEN) { flashMsg("Ma qua ngan!", ">= 4 so"); return; }

  if (!readDigits("Nhap lai:", confirmPin)) { flashMsg("Da huy", ""); return; }
  if (newPin != confirmPin) { flashMsg("Khong khop!", "Thu lai"); return; }

  correctPIN = newPin;
  savePIN(newPin);
  Serial.println("LOG:PINCHANGED");
  digitalWrite(LED_GREEN, HIGH);
  flashMsg("Doi ma OK!", "");
  digitalWrite(LED_GREEN, LOW);
}

// ---------- The RFID ----------
void handleRFID() {
  if (!rfid.PICC_IsNewCardPresent()) return;
  if (!rfid.PICC_ReadCardSerial()) return;

  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    uid += (rfid.uid.uidByte[i] < 0x10 ? " 0" : " ");
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.trim();
  uid.toUpperCase();
  Serial.print("LOG:UID:"); Serial.println(uid);   // dung de lay UID the that

  bool ok = false;
  for (int i = 0; i < allowedCount; i++) {
    String a = allowedUID[i]; a.toUpperCase();
    if (uid == a) { ok = true; break; }
  }
  if (ok) unlockDoor("CARD");
  else    denyAccess("CARD");

  rfid.PICC_HaltA();
}

// ---------- Mo / Khoa ----------
void unlockDoor(String method) {
  Serial.print("LOG:UNLOCK:"); Serial.println(method);
  wrongAttempts = 0;
  digitalWrite(LED_RED, LOW);
  digitalWrite(LED_GREEN, HIGH);
  lockServo.write(UNLOCK_ANGLE);
  lcd.clear();
  lcd.setCursor(0,0); lcd.print("MO CUA - OK");
  lcd.setCursor(0,1); lcd.print(method);
  delay(3000);
  lockDoor();
  showIdle();
}

void lockDoor() {
  lockServo.write(LOCK_ANGLE);
  digitalWrite(LED_GREEN, LOW);
  digitalWrite(LED_RED, HIGH);
}

void denyAccess(String method) {
  Serial.print("LOG:DENY:"); Serial.println(method);
  wrongAttempts++;
  lcd.clear();
  lcd.setCursor(0,0); lcd.print("TU CHOI!");
  lcd.setCursor(0,1); lcd.print(method);
  for (int i = 0; i < 3; i++) {           // nhap nhay LED do
    digitalWrite(LED_RED, LOW);  delay(120);
    digitalWrite(LED_RED, HIGH); delay(120);
  }
  if (wrongAttempts >= 3) {               // sai 3 lan -> khoa tam
    lcd.clear(); lcd.setCursor(0,0); lcd.print("KHOA 5 giay!");
    Serial.println("LOG:LOCKOUT");
    delay(5000);
    wrongAttempts = 0;
  }
  delay(800);
  showIdle();
}

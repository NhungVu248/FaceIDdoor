# Khóa cửa thông minh (FaceID + Mã + Thẻ) — Bài tập lớn Hệ nhúng

Hệ thống mở khóa bằng **3 cách**: khuôn mặt (máy tính nhận diện), mã PIN (keypad), thẻ RFID (RC522).
Servo SG90 đóng vai trò chốt khóa. Cùng một bộ code chạy cho **cả bản mô phỏng Wokwi lẫn phần cứng thật**.

## Kiến trúc

```
PC + Webcam (faceid_bridge.py: nhận diện khuôn mặt)
        │  gửi 'F' qua Serial (RFC2217 khi mô phỏng / cổng COM khi thật)
        ▼
Arduino UNO (sketch.ino)
  ├─ Keypad 4x4  → mã PIN
  ├─ RFID RC522  → thẻ
  ├─ LCD1602 I2C → màn hình trạng thái
  ├─ Servo       → chốt khóa (0°=khóa, 90°=mở)
  └─ LED xanh/đỏ → báo hiệu
```

## File trong gói
- `sketch/sketch.ino` — firmware Arduino (logic khóa cửa).
- `diagram.json` — sơ đồ mạch Wokwi (điểm khởi đầu).
- `wokwi.toml` — bật cổng serial ảo RFC2217 cho bản VS Code.
- `face_engine.py` — engine nhận diện khuôn mặt dùng chung (**OpenCV LBPH, KHÔNG cần dlib**).
- `enroll_face.py` — chụp ~40 ảnh khuôn mặt từ webcam để đăng ký (chạy 1 lần / người).
- `test_face.py` — test nhận diện độc lập (không cần Arduino), dùng để chỉnh ngưỡng.
- `faceid_bridge.py` — nhận diện khuôn mặt + gửi tín hiệu `F` mở khóa qua Serial.
- `compile.ps1` — biên dịch firmware ra `build/*.hex/.elf` bằng arduino-cli kèm Arduino IDE.
- `*.dlib.py.bak` — bản cũ dùng `face_recognition`/dlib (lưu để tham khảo, không bắt buộc).

> **Lưu ý phiên bản:** máy đang dùng Python 3.13 nên bộ script đã chuyển sang **OpenCV LBPH**
> (`opencv-contrib-python`) — cài 1 lệnh, không cần CMake/Visual C++ Build Tools như dlib.

## Sơ đồ chân (Wokwi & mạch thật giống nhau)

| Khối | Chân UNO |
|---|---|
| RC522: RST / SDA / MOSI / MISO / SCK | D9 / D10 / D11 / D12 / D13 (+3.3V, GND) |
| Keypad hàng R1–R4 | D2, D3, D4, D5 |
| Keypad cột C1–C4 | D6, D7, D8, A0 |
| LCD1602 I2C: SDA / SCL | A4 / A5 (+5V, GND) |
| Servo (tín hiệu) | A1 (+5V, GND) |
| LED xanh / đỏ | A2 / A3 (qua trở 220Ω) |
| **Serial nối PC** | **D0/D1 — để trống cho USB** |

> Thư viện Arduino cần cài: **MFRC522, LiquidCrystal I2C, Keypad, Servo**.

## Giao thức Serial
- PC → UNO: `F\n` hoặc `F:<tên>\n` (kèm tên người được nhận diện để hiện trên LCD).
- UNO → PC: trước mỗi log ghi `TIME:YYYY-MM-DD HH:MM:SS` (từ RTC), sau đó là:
  `LOG:UNLOCK:<src>[:tên]`, `LOG:DENY:<src>`, `LOG:UID:<uid>`,
  `LOG:UIDADD:<uid>`, `LOG:UIDDEL:<uid>`, `LOG:UIDCLEAR`,
  `LOG:LOCKOUT`, `LOG:PINCHANGED`, `LOG:DOORBELL`.
- Cầu nối Python (`faceid_bridge.py`) ghi mọi sự kiện vào **`access.log`** kèm timestamp PC.

## Phím keypad
- Chữ số + `#` = nhập & xác nhận mã PIN; `*` = xóa.
- `A` = mở cửa từ bên trong (exit).
- `B` = **đổi mật khẩu** (cũ → mới ≥4 số → nhập lại). Lưu **EEPROM**.
- `C` = **quản trị thẻ RFID** (yêu cầu nhập PIN trước):
  - `1` = thêm thẻ → quẹt thẻ mới (tối đa 8 thẻ trong EEPROM).
  - `2` = xóa thẻ → quẹt thẻ cần xóa.
  - `9` = xóa toàn bộ danh sách (xác nhận lại).
  - `*` = thoát.
- `D` = **bấm chuông cửa** (buzzer kêu 2 tông, gửi `LOG:DOORBELL`).

## Báo hiệu bằng buzzer
- Bíp ngắn cao: nhấn phím / mở khóa OK.
- Bíp dài trầm: từ chối.
- Hú nhiều tiếng: khóa tạm sau 3 lần sai liên tiếp.
- 2 tông: chuông cửa.

## Liveness chống ảnh in / ảnh điện thoại
`faceid_bridge.py` chỉ gửi tín hiệu mở khóa sau khi (1) nhận diện đúng người 5 khung liên tiếp **và** (2) người đó **chớp mắt** ít nhất 1 lần trong 8 giây. Dùng Haar eye cascade có sẵn trong OpenCV — không cần thư viện thêm.

---

## GIAI ĐOẠN 1 — Mô phỏng

### Bước A (làm trước, dễ nhất): test toàn bộ trừ FaceID trên wokwi.com
1. Vào https://wokwi.com → New Project → Arduino UNO.
2. Dán nội dung `sketch.ino` vào tab code; dán `diagram.json` vào tab diagram.
   - Nếu Wokwi báo đỏ một chân nào đó (do tên chân hơi khác), bấm vào linh kiện để xem đúng tên chân rồi nối lại — chỉ mất 1 phút.
3. Mở **Library Manager**, thêm: MFRC522, LiquidCrystal I2C, Keypad, Servo.
4. Bấm ▶ chạy. Thử:
   - Nhập `1234` trên keypad rồi `#` → servo quay mở, LED xanh, LCD "MO CUA".
   - Click module RC522 → chọn thẻ → Tap. Xem dòng `LOG:UID:..` trong Serial Monitor để biết UID, rồi cập nhật `allowedUID[]` trong code.
   - **Test FaceID thủ công:** gõ `F` vào ô Serial Monitor → cửa mở. (Chứng minh đường FaceID hoạt động.)

### Bước B: FaceID tự động bằng webcam (Wokwi VS Code + Python)
1. Cài **Wokwi for VS Code** (extension) → đã cài sẵn (v3.6.0). Lần đầu chạy mô phỏng nó sẽ
   mở trang lấy **license miễn phí** — đăng nhập rồi dán license vào, chỉ làm 1 lần.
2. `sketch/`, `diagram.json`, `wokwi.toml` đã ở cùng thư mục dự án.
3. Biên dịch firmware → đã tạo sẵn `build/sketch.ino.hex` + `.elf`. Khi sửa code, chạy lại:
   `powershell -ExecutionPolicy Bypass -File compile.ps1`
4. Cài Python (đã cài sẵn): `pip install opencv-contrib-python numpy pyserial`
5. Đăng ký khuôn mặt: `python enroll_face.py <tên>` (ví dụ `python enroll_face.py an`) → chụp ~40 ảnh.
6. Kiểm tra nhận diện trước: `python test_face.py` (xem Bước 1 ở dưới).
7. Bấm chạy mô phỏng trong VS Code (**để tab mô phỏng hiển thị**, nếu ẩn đi nó sẽ tạm dừng).
8. Chạy `python faceid_bridge.py`. Đưa mặt trước webcam → script gửi `F` → cửa mở tự động.

---

## GIAI ĐOẠN 2 — Sản phẩm thật

1. Lắp mạch thật trên breadboard đúng theo bảng chân ở trên.
   - **Cấp nguồn 5V riêng cho servo** (module nguồn breadboard trong kit), chung GND với UNO, tránh sụt áp làm UNO reset.
   - LCD thật: nếu là LCD1602 song song (không có mạch I2C), gắn thêm mô-đun chuyển I2C (rẻ) để giữ đúng 2 dây A4/A5.
2. Nạp `sketch.ino` vào UNO qua USB (Arduino IDE).
3. Trong `faceid_bridge.py`, đổi `PORT = "rfc2217://localhost:4000"` thành cổng COM thật của Arduino (xem Device Manager, ví dụ `"COM5"`).
4. Cắm webcam, chạy `python faceid_bridge.py`. Mọi thứ còn lại y hệt bản mô phỏng.
5. Gắn servo vào mô hình cửa (bìa/mica), tinh chỉnh góc `LOCK_ANGLE` / `UNLOCK_ANGLE`.

---

## Xử lý lỗi thường gặp
- **Webcam không mở / màn hình đen**: đổi `CAM_INDEX = 0` thành `1` trong `enroll_face.py`,
  `test_face.py`, `faceid_bridge.py`. Đóng các app khác đang chiếm webcam (Teams, Zoom...).
- **Nhận nhầm / không nhận ra**: LBPH trả `conf` (càng nhỏ càng giống). Xem `conf` khi mặt bạn ở
  trong khung và khi người khác ở trong khung, đặt `THRESHOLD` nằm giữa 2 vùng đó. Chụp lại bằng
  `enroll_face.py` với nhiều góc/biểu cảm cũng giúp ổn định hơn.
- **Muốn dùng `face_recognition` (dlib) thay vì OpenCV**: cần CMake + "Desktop development with C++"
  (Visual Studio Build Tools), khó trên Python 3.13. Bản dlib cũ nằm ở `*.dlib.py.bak`.
- **Serial bị "garbage"**: sai baud. Giữ `Serial.begin(115200)` và Python `BAUD=115200` khớp nhau.
- **Wokwi VS Code không có serial**: đảm bảo tab mô phỏng đang hiển thị; kiểm tra `rfc2217ServerPort = 4000` và Python dùng đúng `rfc2217://localhost:4000`.
- **Servo giật, UNO reset**: do servo ăn dòng — cấp nguồn ngoài 5V cho servo.
- **Nhận nhầm mặt**: giảm `TOLERANCE` (vd 0.40) và tăng `REQUIRED_HITS`.

## Ghi vào báo cáo (gợi ý được điểm)
- Phân tích **giới hạn bảo mật**: nhận diện 2D dễ bị qua mặt bằng ảnh in → đề xuất chống giả mạo (liveness): yêu cầu chớp mắt/quay đầu.
- Giải thích vì sao FaceID phải chạy trên PC (UNO không có camera/đủ lực xử lý) và hướng nâng cấp: ESP32-CAM hoặc Raspberry Pi để biến thành thiết bị độc lập.

// Bao cao BTL He nhung - Nhom N07-14 - Da cap nhat 8 chuc nang moi
// Mau Truong DH Phenikaa. Font Times New Roman 13pt, kho A4, le VN.
const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, HeadingLevel, TableOfContents, BorderStyle, WidthType,
  ShadingType, VerticalAlign, PageBreak, Footer, PageNumber, LevelFormat,
  ExternalHyperlink,
} = require("docx");

const TNR = "Times New Roman";
const SZ = 26;         // 13pt (half-points)
const GREY = "7F7F7F";

// ------- helpers -------
function body(runs, opts = {}) {
  if (typeof runs === "string") runs = [new TextRun({ text: runs })];
  return new Paragraph({
    alignment: opts.align || AlignmentType.JUSTIFIED,
    spacing: { line: 360, after: 120 },
    indent: opts.noIndent ? undefined : { firstLine: 567 },
    children: runs,
  });
}
function hint(text) {
  return new Paragraph({
    spacing: { line: 360, after: 120 }, indent: { firstLine: 567 },
    children: [new TextRun({ text, italics: true, color: GREY })],
  });
}
function figure(caption) {
  return new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 },
    children: [new TextRun({ text: caption, italics: true, color: GREY })],
  });
}
function bullet(text) {
  return new Paragraph({
    numbering: { reference: "bul", level: 0 },
    spacing: { line: 360, after: 60 },
    children: [new TextRun({ text })],
  });
}
function h1(text) { return new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text })] }); }
function h2(text) { return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text })] }); }
function h3(text) { return new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text })] }); }
function centerTitle(text, size = 28) {
  return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240, after: 240 },
    children: [new TextRun({ text, bold: true, size })] });
}
function code(text) {
  return new Paragraph({
    spacing: { line: 300, after: 60 },
    shading: { fill: "F2F2F2", type: ShadingType.CLEAR },
    children: [new TextRun({ text, font: "Consolas", size: 22 })],
  });
}
function cell(text, { bold = false, w, fill, align = AlignmentType.LEFT } = {}) {
  return new TableCell({
    width: { size: w, type: WidthType.DXA },
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    verticalAlign: VerticalAlign.CENTER,
    shading: fill ? { fill, type: ShadingType.CLEAR } : undefined,
    children: [new Paragraph({ alignment: align, spacing: { line: 276 },
      children: [new TextRun({ text, bold })] })],
  });
}
const B = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const BORDERS = { top: B, bottom: B, left: B, right: B, insideHorizontal: B, insideVertical: B };
function table(headers, rows, widths) {
  const total = widths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths, borders: BORDERS,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) =>
        cell(h, { bold: true, w: widths[i], fill: "D9E2F3", align: AlignmentType.CENTER })) }),
      ...rows.map(r => new TableRow({ children: r.map((c, i) =>
        cell(c, { w: widths[i], align: i === 0 ? AlignmentType.CENTER : AlignmentType.LEFT })) })),
    ],
  });
}
function emptyRows(n, cols) { return Array.from({ length: n }, () => Array(cols).fill(" ")); }

const CW = 9071;

// =========================================================
// TRANG BIA
// =========================================================
const cover = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 },
    children: [new TextRun({ text: "BỘ GIÁO DỤC VÀ ĐÀO TẠO", bold: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 },
    children: [new TextRun({ text: "TRƯỜNG ĐẠI HỌC PHENIKAA", bold: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 },
    children: [new TextRun({ text: "[Chèn logo Trường Đại học Phenikaa]", italics: true, color: GREY })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 480, after: 120 },
    children: [new TextRun({ text: "BÁO CÁO BÀI TẬP LỚN", bold: true, size: 40 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 480 },
    children: [new TextRun({ text: "HỌC PHẦN: HỆ NHÚNG", bold: true, size: 30 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 },
    children: [new TextRun({ text: "ĐỀ TÀI:", bold: true, size: 28 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 480 },
    children: [new TextRun({ text: "HỆ THỐNG KHÓA CỬA THÔNG MINH SỬ DỤNG NHẬN DIỆN KHUÔN MẶT, MÃ PIN VÀ THẺ RFID CÓ CHỐNG GIẢ MẠO KHUÔN MẶT", bold: true, size: 28 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 },
    children: [new TextRun({ text: "Nhóm: ", bold: true }), new TextRun({ text: "N07 – 14" })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 },
    children: [new TextRun({ text: "Giảng viên hướng dẫn: ", bold: true }), new TextRun({ text: "<tên giảng viên>", italics: true, color: GREY })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240, after: 120 },
    children: [new TextRun({ text: "Danh sách thành viên:", bold: true })] }),
  table(["Mã sinh viên", "Họ và tên", "Lớp"], emptyRows(4, 3), [2400, 4271, 2400]),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 720 },
    children: [new TextRun({ text: "Hà Nội, năm 2026", bold: true })] }),
  new Paragraph({ children: [new PageBreak()] }),
];

// =========================================================
// MUC LUC
// =========================================================
const mucluc = [
  centerTitle("MỤC LỤC"),
  new TableOfContents("Muc luc", { hyperlink: true, headingStyleRange: "1-3" }),
  new Paragraph({ spacing: { before: 120 },
    children: [new TextRun({ text: "(Bấm chọn mục lục trong Word → F9 → Update entire table để cập nhật số trang.)", italics: true, color: GREY })] }),
  new Paragraph({ children: [new PageBreak()] }),
];

// =========================================================
// PHAN CONG CONG VIEC
// =========================================================
const phancong = [
  h1("PHÂN CÔNG CÔNG VIỆC"),
  table(["Mã SV", "Họ và tên", "Nhiệm vụ"], emptyRows(4, 3), [1800, 2800, 4471]),
  new Paragraph({ children: [new PageBreak()] }),
];

// =========================================================
// DANH SACH HINH ANH
// =========================================================
const dshinh = [
  h1("DANH SÁCH HÌNH ẢNH"),
  table(["STT", "Hình", "Trang"], [
    ["1", "Hình 2.1. Sơ đồ kiến trúc tổng thể của hệ thống", " "],
    ["2", "Hình 3.1. Sơ đồ kết nối mạch trên Wokwi (đã có breadboard)", " "],
    ["3", "Hình 4.1. Lưu đồ thuật toán firmware Arduino", " "],
    ["4", "Hình 4.2. Sơ đồ luồng đổi mật khẩu và quản trị thẻ RFID", " "],
    ["5", "Hình 4.3. Minh họa liveness chớp mắt chống ảnh giả", " "],
    ["6", "Hình 4.4. Kết quả nhận diện khuôn mặt và hiển thị tên trên LCD", " "],
    ["7", "Hình 4.5. Trích đoạn file access.log ghi nhật ký truy cập", " "],
  ], [900, 6671, 1500]),
  new Paragraph({ children: [new PageBreak()] }),
];

// =========================================================
// DANH SACH BANG BIEU
// =========================================================
const dsbang = [
  h1("DANH SÁCH BẢNG BIỂU"),
  table(["STT", "Bảng biểu", "Trang"], [
    ["1", "Bảng 2.1. Danh sách linh kiện và chức năng", " "],
    ["2", "Bảng 3.1. Sơ đồ phân công chân kết nối", " "],
    ["3", "Bảng 4.1. Ý nghĩa các phím chức năng trên keypad", " "],
    ["4", "Bảng 4.2. Bản đồ EEPROM lưu PIN và danh sách thẻ RFID", " "],
    ["5", "Bảng 4.3. Bốn kiểu âm thanh của buzzer", " "],
    ["6", "Bảng 4.4. Giao thức truyền thông giữa máy tính và Arduino", " "],
  ], [900, 6671, 1500]),
  new Paragraph({ children: [new PageBreak()] }),
];

// =========================================================
// 1. MO DAU
// =========================================================
const ch1 = [
  h1("1. Mở đầu"),
  h2("1.1. Lý do chọn đề tài"),
  body("Cùng với sự phát triển của Internet vạn vật (IoT) và nhà thông minh, nhu cầu về một hệ thống kiểm soát ra vào vừa an toàn vừa tiện lợi ngày càng tăng. Các loại khóa cơ truyền thống dễ bị sao chép chìa, trong khi khóa chỉ dùng một phương thức xác thực lại thiếu linh hoạt khi người dùng quên mã hoặc mất thẻ. Hơn nữa, nhiều hệ thống nhận diện khuôn mặt phổ biến vẫn có thể bị đánh lừa chỉ bằng một tấm ảnh in hoặc ảnh hiển thị trên màn hình điện thoại – lỗ hổng bảo mật nghiêm trọng."),
  body("Xuất phát từ thực tế đó, nhóm chọn đề tài “Hệ thống khóa cửa thông minh” sử dụng đồng thời ba phương thức mở khóa: nhận diện khuôn mặt (có chống giả mạo bằng chớp mắt), mã PIN và thẻ RFID. Đề tài vận dụng tổng hợp kiến thức môn Hệ nhúng (vi điều khiển, cảm biến, cơ cấu chấp hành, giao tiếp nối tiếp, EEPROM, RTC) kết hợp với thị giác máy tính, tạo ra một sản phẩm có tính ứng dụng thực tế cao."),
  h2("1.2. Mục tiêu và phạm vi đề tài"),
  body("Mục tiêu: thiết kế và chế tạo mô hình khóa cửa thông minh điều khiển bằng Arduino UNO, có khả năng mở khóa bằng ba phương thức độc lập, chống giả mạo bằng ảnh in / ảnh điện thoại, có chức năng đổi mật khẩu và quản trị thẻ động, ghi nhật ký truy cập kèm thời gian thực."),
  body("Phạm vi thực hiện gồm hai giai đoạn:", { noIndent: false }),
  bullet("Giai đoạn 1 – Mô phỏng (phạm vi của báo cáo này): kiểm chứng phần cứng và logic trên phần mềm Wokwi có sử dụng breadboard, kết hợp chương trình Python nhận diện khuôn mặt qua webcam của máy tính."),
  bullet("Giai đoạn 2 – Sản phẩm thật (hướng phát triển): lắp mạch trên breadboard vật lý theo đúng sơ đồ đã mô phỏng, nạp cùng firmware, gắn cơ cấu khóa bằng servo và tinh chỉnh cho môi trường vận hành thực."),
  h2("1.3. Yêu cầu chức năng"),
  bullet("Mở khóa bằng khuôn mặt: máy tính nhận diện khuôn mặt hợp lệ và gửi tín hiệu mở khóa cho Arduino, kèm tên người để hiển thị trên LCD."),
  bullet("Mở khóa bằng mã PIN nhập trên bàn phím keypad 4×4."),
  bullet("Mở khóa bằng thẻ RFID hợp lệ (đối chiếu UID với danh sách lưu trong EEPROM)."),
  bullet("Đổi mật khẩu và quản trị danh sách thẻ (thêm/xóa) trực tiếp trên keypad."),
  bullet("Chống giả mạo bằng ảnh in / ảnh điện thoại: yêu cầu chớp mắt trước khi mở."),
  bullet("Chuông cửa: bấm phím dành riêng để buzzer báo hiệu cho chủ nhà."),
  bullet("Cảnh báo bằng buzzer khi nhập sai; nhập sai 3 lần liên tiếp sẽ khóa tạm thời."),
  bullet("Hiển thị lịch sử mở khóa gần nhất trên LCD và ghi nhật ký truy cập ra file kèm thời gian thực."),
];

// =========================================================
// 2. KIEN TRUC
// =========================================================
const ch2 = [
  h1("2. Kiến trúc hệ thống"),
  h2("2.1. Sơ đồ kiến trúc tổng thể"),
  body("Hệ thống gồm hai phần chính: máy tính kèm webcam đảm nhiệm việc nhận diện khuôn mặt kèm kiểm tra liveness, và mạch Arduino UNO đảm nhiệm việc điều khiển khóa cùng các thiết bị ngoại vi. Hai phần trao đổi dữ liệu với nhau qua cổng nối tiếp (Serial). Máy tính đồng thời ghi lại mọi sự kiện vào file nhật ký."),
  figure("Hình 2.1. Sơ đồ kiến trúc tổng thể của hệ thống"),
  hint("[Gợi ý: chèn sơ đồ khối: PC + Webcam (Python: FaceID + Liveness) → (Serial) → Arduino UNO → Keypad, RFID, LCD, Servo, LED, Buzzer, RTC.]"),
  h2("2.2. Nguyên lý hoạt động"),
  body("Arduino UNO là bộ điều khiển trung tâm, liên tục lắng nghe ba nguồn yêu cầu mở khóa: phím bấm từ keypad, thẻ quẹt qua đầu đọc RFID, và ký tự điều khiển gửi từ máy tính. Khi một yêu cầu được xác thực hợp lệ, Arduino quay servo để mở chốt khóa, bật LED xanh, phát tiếng bíp thành công qua buzzer và hiển thị “MO CUA – <tên>” trên LCD; ngược lại sẽ phát tiếng bíp từ chối và nhấp nháy đèn báo."),
  body("Ở phía máy tính, chương trình Python đọc hình ảnh từ webcam, so khớp khuôn mặt với dữ liệu đã đăng ký; khi nhận đúng người trong nhiều khung liên tiếp, chương trình yêu cầu người đó chớp mắt để chứng minh là người thật (liveness). Chỉ sau khi phát hiện chớp mắt, chương trình mới gửi lệnh mở khóa kèm tên người qua Serial."),
  body("Đồng hồ thời gian thực DS1307 gắn thẳng lên bus I2C cho phép Arduino gắn nhãn thời gian chính xác cho mọi sự kiện, không bị mất khi cắt điện."),
  h2("2.3. Danh sách linh kiện và chức năng"),
  body("Các linh kiện chính của hệ thống được liệt kê trong Bảng 2.1.", { noIndent: false }),
  table(["Linh kiện", "Chức năng trong hệ thống"], [
    ["Máy tính + Webcam", "Nhận diện khuôn mặt, kiểm tra chớp mắt (liveness), gửi lệnh mở khóa qua Serial, ghi nhật ký ra file."],
    ["Arduino UNO", "Bộ điều khiển trung tâm, xử lý toàn bộ logic khóa cửa."],
    ["Keypad 4×4", "Nhập mã PIN, đổi mật khẩu, quản trị thẻ, gọi chuông cửa."],
    ["Module RFID RC522", "Đọc UID thẻ / móc khóa để xác thực."],
    ["Màn hình LCD1602 (I2C)", "Hiển thị trạng thái, lịch sử mở khóa gần nhất."],
    ["Đồng hồ RTC DS1307", "Cấp thời gian thực cho nhật ký, giữ giờ khi mất điện nhờ pin CR2032."],
    ["Servo SG90", "Đóng/mở chốt khóa (0° = khóa, 90° = mở)."],
    ["Buzzer chủ động 5V", "Báo hiệu bằng âm thanh (thành công / từ chối / khóa tạm / chuông cửa / click phím)."],
    ["LED xanh (LED trạng thái)", "Báo hiệu khi cửa được mở."],
    ["Breadboard nửa cỡ (half-size)", "Nền cắm dây, thuận tiện chuyển từ Wokwi sang phần cứng thật."],
  ], [3000, 6071]),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 },
    children: [new TextRun({ text: "Bảng 2.1. Danh sách linh kiện và chức năng", italics: true })] }),
];

// =========================================================
// 3. PHAN CUNG
// =========================================================
const ch3 = [
  h1("3. Thiết kế và triển khai phần cứng"),
  h2("3.1. Sơ đồ kết nối tổng thể"),
  body("Toàn bộ ngoại vi được cắm trên breadboard nửa cỡ (half-size) và nối về Arduino UNO theo sơ đồ ở Hình 3.1. Đầu đọc RFID dùng giao tiếp SPI, màn hình LCD và đồng hồ RTC dùng chung bus I2C (SDA/SCL), keypad và LED/buzzer dùng các chân vào/ra số."),
  figure("Hình 3.1. Sơ đồ kết nối mạch trên Wokwi (đã có breadboard)"),
  h3("3.1.1. Khối điều khiển trung tâm"),
  body("Arduino UNO (vi điều khiển ATmega328P) đóng vai trò trung tâm, đọc tín hiệu từ các khối nhập liệu, xử lý logic xác thực và điều khiển các khối chấp hành."),
  h3("3.1.2. Khối nhập liệu"),
  body("Gồm bàn phím keypad 4×4 (nhập mã PIN, quản trị hệ thống) và module RFID RC522 (đọc UID thẻ qua giao tiếp SPI ở các chân SDA, SCK, MOSI, MISO, RST)."),
  h3("3.1.3. Khối thời gian thực"),
  body("Module DS1307 giao tiếp qua bus I2C, chia sẻ hai chân SDA (A4) và SCL (A5) với LCD nhờ hai địa chỉ khác nhau (LCD 0x27, DS1307 0x68). Pin lithium CR2032 gắn trên module giữ cho đồng hồ tiếp tục chạy khi mất điện, đảm bảo nhật ký luôn có thời gian đúng."),
  h3("3.1.4. Khối hiển thị và chấp hành"),
  body("Gồm màn hình LCD1602 giao tiếp I2C (hiển thị trạng thái và lịch sử), servo SG90 (cơ cấu khóa), LED xanh báo trạng thái, và buzzer chủ động 5V phát các kiểu âm khác nhau tùy sự kiện."),
  h2("3.2. Bảng phân công chân kết nối"),
  body("Bảng 3.1 tóm tắt việc sử dụng 20 chân của Arduino UNO. Do UNO chỉ có 20 chân số/analog dùng được (D0/D1 dành cho USB Serial), nhóm đã bỏ LED đỏ và thay bằng buzzer trên chân A3, đúng với thiết kế của các khóa cửa thương mại phổ biến."),
  table(["Khối", "Chân Arduino UNO"], [
    ["RFID RC522: RST / SDA / MOSI / MISO / SCK", "D9 / D10 / D11 / D12 / D13 (+3.3V, GND)"],
    ["Keypad – hàng R1–R4", "D2, D3, D4, D5"],
    ["Keypad – cột C1–C4", "D6, D7, D8, A0"],
    ["LCD1602 I2C và RTC DS1307 (dùng chung)", "A4 (SDA), A5 (SCL) (+5V, GND)"],
    ["Servo SG90 (chân tín hiệu)", "A1 (+5V ngoài khi lắp thật, GND)"],
    ["LED xanh (trạng thái)", "A2 (qua điện trở 220 Ω)"],
    ["Buzzer chủ động 5V", "A3 (+ GND)"],
  ], [5000, 4071]),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 },
    children: [new TextRun({ text: "Bảng 3.1. Sơ đồ phân công chân kết nối", italics: true })] }),
  h2("3.3. Mô phỏng trên Wokwi và chuẩn bị cho phần cứng thật"),
  body("Toàn bộ mạch được kiểm chứng trên trình mô phỏng Wokwi có breadboard, giúp bố cục dây rất sát với việc lắp thật: mỗi khối được đặt trên một vùng của breadboard, các bus nguồn (5V, GND) chạy dọc hai thanh nguồn, các đường tín hiệu nối về Arduino qua các dây jumper riêng biệt."),
  body("Nhờ cách bố trí đó, sơ đồ ở Giai đoạn 1 có thể chuyển gần như nguyên xi sang phần cứng thật ở Giai đoạn 2 (hướng phát triển). Khi lắp thật cần lưu ý: servo được cấp nguồn 5V riêng và nối chung GND với Arduino nhằm tránh sụt áp gây reset vi điều khiển; buzzer chọn loại chủ động 5V (không cần mạch dao động) để đơn giản mã lập trình; module DS1307 gắn thêm pin CR2032 để giữ giờ khi mất điện."),
];

// =========================================================
// 4. PHAN MEM
// =========================================================
const ch4 = [
  h1("4. Thiết kế và triển khai phần mềm"),
  h2("4.1. Firmware trên Arduino"),
  body("Firmware được lập trình bằng Arduino IDE (C++), sử dụng các thư viện MFRC522, LiquidCrystal I2C, Keypad, Servo, EEPROM và RTClib. Trong vòng lặp chính, chương trình lần lượt kiểm tra ba nguồn mở khóa (Serial, keypad, RFID) theo cơ chế không chặn (non-blocking); song song đó, mỗi 3 giây LCD luân phiên đổi giữa màn hình chào và màn hình lịch sử mở khóa gần nhất."),
  figure("Hình 4.1. Lưu đồ thuật toán firmware Arduino"),
  hint("[Gợi ý: chèn lưu đồ: setup → khóa cửa + nạp PIN/danh sách UID từ EEPROM → vòng lặp kiểm tra Face/PIN/Thẻ + cập nhật màn hình idle.]"),
  h3("4.1.1. Các phím chức năng trên keypad"),
  body("Ngoài các phím số dùng để nhập PIN, nhóm quy ước bốn phím chức năng A, B, C, D như trong Bảng 4.1."),
  table(["Phím", "Chức năng"], [
    ["0–9", "Nhập mã PIN; kết thúc bằng # để xác nhận, * để xóa."],
    ["A", "Mở cửa từ bên trong (EXIT)."],
    ["B", "Đổi mật khẩu (mã cũ → mã mới ≥ 4 số → nhập lại)."],
    ["C", "Vào chế độ quản trị thẻ RFID (thêm / xóa / xóa toàn bộ). Yêu cầu PIN trước."],
    ["D", "Chuông cửa – buzzer kêu 2 tông thông báo có khách."],
  ], [1500, 7571]),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 },
    children: [new TextRun({ text: "Bảng 4.1. Ý nghĩa các phím chức năng trên keypad", italics: true })] }),
  h3("4.1.2. Đổi mật khẩu và lưu EEPROM"),
  body("Khi bấm phím “B”, hệ thống lần lượt yêu cầu nhập mã cũ, mã mới (tối thiểu 4 chữ số) và nhập lại để xác nhận. Mã mới được lưu vào bộ nhớ EEPROM của vi điều khiển nên không bị mất khi tắt nguồn. Một byte đánh dấu (magic byte 0x42) được dùng để nhận biết EEPROM đã được khởi tạo hay chưa; nếu chưa, firmware ghi mã mặc định “1234” vào."),
  h3("4.1.3. Quản trị danh sách thẻ RFID trong EEPROM"),
  body("Trước đây danh sách UID cho phép được hard-code trong mã nguồn nên muốn thêm / xóa thẻ phải nạp lại firmware. Ở phiên bản mới, nhóm chuyển toàn bộ danh sách sang EEPROM (tối đa 8 thẻ, mỗi thẻ 4 byte) và cung cấp giao diện quản trị ngay trên keypad qua phím “C”: nhập PIN, sau đó chọn 1 = thêm (quẹt thẻ mới), 2 = xóa (quẹt thẻ cần xóa), 9 = xóa toàn bộ. Bản đồ vùng nhớ EEPROM được trình bày trong Bảng 4.2."),
  table(["Địa chỉ EEPROM", "Ý nghĩa"], [
    ["0", "Magic byte PIN = 0x42 (dấu hiệu đã khởi tạo)."],
    ["1", "Độ dài PIN hiện hành (4–8 chữ số)."],
    ["2 – 9", "Các ký tự của PIN."],
    ["10", "Magic byte danh sách UID = 0x55."],
    ["11", "Số lượng UID đang lưu (0–8)."],
    ["12 – 43", "Tối đa 8 UID, mỗi UID 4 byte."],
  ], [3000, 6071]),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 },
    children: [new TextRun({ text: "Bảng 4.2. Bản đồ EEPROM lưu PIN và danh sách thẻ RFID", italics: true })] }),
  figure("Hình 4.2. Sơ đồ luồng đổi mật khẩu và quản trị thẻ RFID"),
  h3("4.1.4. Chuông cửa và cảnh báo bằng buzzer"),
  body("Nhóm thay LED đỏ bằng buzzer chủ động 5V để có thêm kênh báo hiệu bằng âm thanh, đúng với các khóa cửa thương mại. Firmware phát bốn kiểu âm thanh khác biệt để người dùng dễ nhận biết trạng thái (Bảng 4.3)."),
  table(["Kiểu âm", "Sự kiện"], [
    ["Click ngắn cao (~3 kHz, 25 ms)", "Xác nhận đã nhận phím bấm."],
    ["Bíp ngắn cao (~2 kHz, 120 ms)", "Mở khóa thành công / đổi mã thành công."],
    ["Bíp dài trầm (~400 Hz, 600 ms)", "Từ chối truy cập (sai mã / sai thẻ)."],
    ["Hú 5 tiếng (~1.5 kHz)", "Khóa tạm 5 giây sau 3 lần sai."],
    ["2 tông “ding-dong” (1.2 → 0.9 kHz)", "Chuông cửa (bấm phím D)."],
  ], [3000, 6071]),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 },
    children: [new TextRun({ text: "Bảng 4.3. Bốn kiểu âm thanh của buzzer", italics: true })] }),
  h3("4.1.5. Hiển thị lịch sử mở khóa trên LCD"),
  body("Sau mỗi lần mở khóa thành công, firmware lưu lại nguồn (FACE / CODE / CARD / EXIT), tên người (nếu có) và giờ hiện tại từ DS1307. Ở chế độ chờ, LCD luân phiên mỗi 3 giây giữa hai màn hình: màn hình chào “SMART DOOR LOCK / Face/Card/Code” và màn hình lịch sử “Lan cuoi: 14:32 CODE”. Nhờ đó chủ nhà có thể liếc nhìn LCD là biết lần mở khóa gần nhất."),
  h3("4.1.6. Đồng hồ thời gian thực DS1307"),
  body("Module DS1307 giao tiếp qua bus I2C cùng LCD. Lần đầu nạp firmware, RTC được đặt giờ theo thời điểm biên dịch (__DATE__ __TIME__). Trước mỗi dòng LOG gửi ra Serial, firmware in trước một dòng TIME: có định dạng “YYYY-MM-DD HH:MM:SS”; đây là nguồn thời gian chuẩn cho toàn hệ thống, đặc biệt hữu ích khi lắp thật (máy tính có thể không luôn kết nối)."),
  h2("4.2. Chương trình nhận diện khuôn mặt trên máy tính"),
  body("Chương trình viết bằng Python, sử dụng thư viện OpenCV với thuật toán LBPH (Local Binary Patterns Histograms) để nhận diện khuôn mặt mà không cần dlib. Toàn bộ engine được gói trong module face_engine.py, dùng chung cho ba script: enroll_face.py (đăng ký), test_face.py (kiểm tra riêng), faceid_bridge.py (kết nối Arduino)."),
  h3("4.2.1. Đăng ký và huấn luyện khuôn mặt"),
  body("Mỗi người dùng được chụp khoảng 40 ảnh khuôn mặt từ webcam ở nhiều góc độ và biểu cảm, lưu vào thư mục dữ liệu riêng. Chương trình phát hiện khuôn mặt bằng bộ phân loại Haar Cascade, chuẩn hóa kích thước và cân bằng histogram rồi huấn luyện mô hình LBPH. Kiến trúc thư mục nhiều ảnh / người giúp mô hình chính xác hơn nhiều so với 1 ảnh chân dung tĩnh."),
  h3("4.2.2. Chống giả mạo bằng chớp mắt (liveness)"),
  body("Một trong những lỗ hổng lớn nhất của nhận diện khuôn mặt 2D là dễ bị đánh lừa bằng ảnh in hoặc ảnh hiển thị trên màn hình điện thoại. Để khắc phục, nhóm bổ sung bước kiểm tra liveness dựa trên chớp mắt: sau khi nhận diện đúng người trong 5 khung hình liên tiếp, chương trình yêu cầu người dùng chớp mắt ít nhất một lần trong vòng 8 giây, mới gửi lệnh mở khóa."),
  body("Việc phát hiện mắt được thực hiện bằng bộ phân loại Haar “eye_tree_eyeglasses” có sẵn trong OpenCV (không cần dlib hay MediaPipe): trong vùng nửa trên khuôn mặt, nếu phát hiện được từ một mắt trở lên thì coi là “mắt mở”; ngược lại là “mắt đóng”. Một lần chớp hợp lệ là chuyển từ mở → đóng → mở trong khoảng 2 – 8 khung hình (tương đương khoảng 0,3 giây). Ảnh in và ảnh trên điện thoại không thể chớp mắt nên bị hệ thống từ chối, được ghi vào nhật ký với thông báo “LIVENESS FAIL … nghi ngờ ANH GIA”."),
  figure("Hình 4.3. Minh họa liveness chớp mắt chống ảnh giả"),
  h3("4.2.3. Nhận diện và gửi tín hiệu mở khóa kèm tên"),
  body("Sau khi vượt qua bước liveness, chương trình gửi chuỗi “F:<tên>” qua Serial tới Arduino. Firmware tách phần tên và hiển thị trên LCD: “MO CUA – OK / <tên>”, thân thiện hơn hẳn so với việc chỉ hiện “FACE” như phiên bản đầu."),
  figure("Hình 4.4. Kết quả nhận diện khuôn mặt và hiển thị tên trên LCD"),
  h2("4.3. Ghi nhật ký truy cập vào file access.log"),
  body("Trong lúc chạy, chương trình cầu nối trên PC ghi mọi sự kiện vào file access.log với dấu thời gian của máy tính: các dòng bắt đầu bằng “ARDUINO” là log từ Arduino gửi lên (đã có kèm TIME của RTC), các dòng còn lại là sự kiện phía Python (bắt đầu / kết thúc phiên, yêu cầu chớp mắt, gửi lệnh mở khóa, phát hiện ảnh giả). Nhờ đó có thể truy xuất lịch sử ra vào chi tiết, phục vụ điều tra khi có sự cố."),
  code("[2026-07-01 14:32:18] ARDUINO TIME:2026-07-01 14:32:18"),
  code("[2026-07-01 14:32:18] ARDUINO LOG:UNLOCK:CODE"),
  code("[2026-07-01 14:32:45] LIVENESS yeu cau chop mat cho 'nhung'"),
  code("[2026-07-01 14:32:47] UNLOCK_SENT face='nhung' blinks=1"),
  code("[2026-07-01 14:32:47] ARDUINO LOG:UNLOCK:FACE:nhung"),
  code("[2026-07-01 14:35:10] LIVENESS FAIL 'nhung' khong chop mat trong 8s -> nghi ngo ANH GIA"),
  figure("Hình 4.5. Trích đoạn file access.log ghi nhật ký truy cập"),
  h2("4.4. Giao thức truyền thông giữa máy tính và Arduino"),
  table(["Tín hiệu", "Hướng", "Ý nghĩa"], [
    ["F hoặc F:<tên>\\n", "PC → Arduino", "Khuôn mặt đã vượt liveness, yêu cầu mở khóa (có kèm tên để hiện LCD)."],
    ["TIME:YYYY-MM-DD HH:MM:SS", "Arduino → PC", "Dấu thời gian in trước mỗi sự kiện, lấy từ DS1307."],
    ["LOG:UNLOCK:<src>[:tên]", "Arduino → PC", "Đã mở khóa (FACE/CODE/CARD/EXIT)."],
    ["LOG:DENY:<src>", "Arduino → PC", "Từ chối truy cập."],
    ["LOG:UID:<mã>", "Arduino → PC", "UID của thẻ vừa quẹt."],
    ["LOG:UIDADD:<mã> / UIDDEL / UIDCLEAR", "Arduino → PC", "Sự kiện quản trị thẻ."],
    ["LOG:LOCKOUT", "Arduino → PC", "Khóa tạm do sai quá 3 lần."],
    ["LOG:PINCHANGED", "Arduino → PC", "Đã đổi mật khẩu thành công."],
    ["LOG:DOORBELL", "Arduino → PC", "Có người bấm chuông cửa."],
  ], [2600, 2200, 4271]),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 },
    children: [new TextRun({ text: "Bảng 4.4. Giao thức truyền thông giữa máy tính và Arduino", italics: true })] }),
];

// =========================================================
// 5. KET LUAN
// =========================================================
const ch5 = [
  h1("5. Kết luận"),
  h2("5.1. Kết quả đạt được"),
  bullet("Xây dựng thành công mô hình khóa cửa thông minh mở bằng ba phương thức: khuôn mặt, mã PIN và thẻ RFID."),
  bullet("Chống giả mạo bằng ảnh in / ảnh điện thoại nhờ kiểm tra chớp mắt (liveness) sử dụng Haar eye cascade – không cần thư viện nặng như dlib hoặc MediaPipe."),
  bullet("Cho phép đổi mật khẩu và quản trị danh sách thẻ RFID (thêm / xóa / xóa toàn bộ) trực tiếp trên keypad, dữ liệu lưu EEPROM giữ nguyên qua mất điện."),
  bullet("Tích hợp đồng hồ thời gian thực DS1307, buzzer báo hiệu bốn kiểu âm và hiển thị lịch sử mở khóa gần nhất trên LCD."),
  bullet("Ghi nhật ký chi tiết ra file access.log kèm dấu thời gian – có thể phục vụ điều tra khi có sự cố."),
  bullet("Firmware chiếm 68% bộ nhớ Flash và 65% RAM của Arduino UNO, còn dư để mở rộng thêm chức năng."),
  h2("5.2. Hạn chế"),
  bullet("Liveness dựa trên chớp mắt vẫn có thể bị vượt qua bởi video quay lại; muốn mạnh hơn cần kết hợp phát hiện quay đầu, đọc miệng hoặc dùng cảm biến chiều sâu (depth)."),
  bullet("Việc nhận diện khuôn mặt vẫn phải chạy trên máy tính vì Arduino UNO không đủ tài nguyên xử lý."),
  bullet("Chỉ có một LED trạng thái (nhóm đã bỏ LED đỏ để đổi lấy buzzer do UNO hết chân); các cảnh báo trực quan chủ yếu dựa vào âm thanh và LCD."),
  h2("5.3. Hướng phát triển"),
  bullet("Nâng cấp liveness bằng cách yêu cầu quay đầu, đọc miệng, hoặc dùng cảm biến camera có chiều sâu."),
  bullet("Chuyển bộ điều khiển sang ESP32-CAM hoặc Raspberry Pi để thiết bị hoạt động độc lập không cần máy tính, đồng thời có Wi-Fi để cảnh báo qua Telegram/Email."),
  bullet("Thêm module vân tay AS608/R307 làm phương thức mở khóa thứ tư."),
  bullet("Xây dựng ứng dụng điện thoại điều khiển từ xa qua Bluetooth hoặc MQTT."),
  bullet("Cấp mã OTP dùng một lần cho khách, hết hạn sau vài phút và tự hủy sau lần dùng đầu."),
];

// =========================================================
// PHU LUC
// =========================================================
const phuluc = [
  h1("PHỤ LỤC"),
  body("Phụ lục A. Mã nguồn firmware Arduino (sketch/sketch.ino, ~500 dòng, gồm toàn bộ logic ba phương thức mở khóa, đổi mật khẩu, quản trị thẻ, buzzer, RTC, hiển thị lịch sử).", { noIndent: false }),
  body("Phụ lục B. Mã nguồn Python nhận diện khuôn mặt và cầu nối Serial:", { noIndent: false }),
  bullet("face_engine.py – engine LBPH và BlinkDetector dùng chung."),
  bullet("enroll_face.py – chụp ảnh và đăng ký khuôn mặt."),
  bullet("test_face.py – test nhận diện độc lập, tinh chỉnh ngưỡng."),
  bullet("faceid_bridge.py – cầu nối FaceID → Arduino, có liveness chớp mắt và ghi access.log."),
  body("Phụ lục C. Sơ đồ mạch Wokwi (diagram.json) đã có breadboard.", { noIndent: false }),
];

// =========================================================
// TAI LIEU THAM KHAO
// =========================================================
function ref(num, runs) {
  return new Paragraph({ spacing: { line: 360, after: 60 },
    children: [new TextRun({ text: `[${num}]. ` }), ...runs] });
}
function link(url) {
  return new ExternalHyperlink({ link: url, children: [new TextRun({ text: url, style: "Hyperlink" })] });
}
const tltk = [
  h1("TÀI LIỆU THAM KHẢO"),
  ref(1, [new TextRun("Arduino, “Arduino UNO Rev3 – Documentation”, "), link("https://docs.arduino.cc"), new TextRun(" [truy cập tháng 6/2026].")]),
  ref(2, [new TextRun("OpenCV, “Face Recognition with OpenCV (LBPH)”, "), link("https://docs.opencv.org"), new TextRun(" [truy cập tháng 6/2026].")]),
  ref(3, [new TextRun("OpenCV, “Cascade Classifier – haarcascade_eye_tree_eyeglasses”, tài liệu chính thức, 2025.")]),
  ref(4, [new TextRun("Wokwi, “Wokwi – Online ESP32, STM32, Arduino Simulator”, "), link("https://docs.wokwi.com"), new TextRun(" [truy cập tháng 6/2026].")]),
  ref(5, [new TextRun("Adafruit, “RTClib Documentation – DS1307”, "), link("https://adafruit.github.io/RTClib/"), new TextRun(" [truy cập tháng 6/2026].")]),
  ref(6, [new TextRun("NXP Semiconductors, “MFRC522 – Standard performance MIFARE and NTAG frontend”, Datasheet, 2016.")]),
  ref(7, [new TextRun("Ojala T., Pietikäinen M., Mäenpää T., “Multiresolution gray-scale and rotation invariant texture classification with Local Binary Patterns”, IEEE PAMI, 2002.")]),
];

// =========================================================
// DOCUMENT
// =========================================================
const doc = new Document({
  creator: "N07-14 - FaceID Door - BTL He nhung",
  styles: {
    default: { document: { run: { font: TNR, size: SZ } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: TNR, size: 28, bold: true, color: "000000" },
        paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 0, keepNext: true } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: TNR, size: 26, bold: true, color: "000000" },
        paragraph: { spacing: { before: 160, after: 80 }, outlineLevel: 1, keepNext: true } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: TNR, size: 26, bold: true, italics: true, color: "000000" },
        paragraph: { spacing: { before: 120, after: 80 }, outlineLevel: 2, keepNext: true } },
    ],
  },
  numbering: {
    config: [
      { reference: "bul", levels: [
        { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 1080, hanging: 360 } } } }] },
    ],
  },
  sections: [{
    properties: {
      page: {
        size: { width: 11906, height: 16838 },
        margin: { top: 1134, right: 1134, bottom: 1134, left: 1701 },
      },
    },
    footers: {
      default: new Footer({ children: [new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ children: [PageNumber.CURRENT] })],
      })] }),
    },
    children: [
      ...cover, ...mucluc, ...phancong, ...dshinh, ...dsbang,
      ...ch1, ...ch2, ...ch3, ...ch4, ...ch5,
      ...phuluc, ...tltk,
    ],
  }],
});

Packer.toBuffer(doc).then(buf => {
  const out = "N07-NHOM14-BAOCAOHENHUNG.docx";
  fs.writeFileSync(out, buf);
  console.log("Da tao:", out, "size:", buf.length, "bytes");
});

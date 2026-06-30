// Dung suon bao cao BTL He nhung theo mau Truong DH Phenikaa
// Font Times New Roman, co 13 (sz=26 half-points). Kho A4, le VN.
const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, HeadingLevel, TableOfContents, BorderStyle, WidthType,
  ShadingType, VerticalAlign, PageBreak, Footer, PageNumber, LevelFormat,
  ExternalHyperlink, TabStopType, TabStopPosition
} = require("docx");

const TNR = "Times New Roman";
const SZ = 26;          // 13pt
const GREY = "7F7F7F";

// ---------- helpers ----------
// Doan van ban thuong (canh deu, thut dong dau, gian dong 1.5)
function body(runs, opts = {}) {
  if (typeof runs === "string") runs = [new TextRun({ text: runs })];
  return new Paragraph({
    alignment: opts.align || AlignmentType.JUSTIFIED,
    spacing: { line: 360, after: 120 },
    indent: opts.noIndent ? undefined : { firstLine: 567 },
    children: runs,
  });
}
// Goi y mau xam in nghieng (huong dan cho nguoi viet, co the xoa)
function hint(text) {
  return new Paragraph({
    spacing: { line: 360, after: 120 },
    indent: { firstLine: 567 },
    children: [new TextRun({ text, italics: true, color: GREY })],
  });
}
// Cho chen hinh
function figure(caption) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 60 },
    children: [new TextRun({ text: caption, italics: true, color: GREY })],
  });
}
// Bullet
function bullet(text) {
  return new Paragraph({
    numbering: { reference: "bul", level: 0 },
    spacing: { line: 360, after: 60 },
    children: [new TextRun({ text })],
  });
}
function h1(text, bookmark) {
  return new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text })] });
}
function h2(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text })] });
}
function h3(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text })] });
}
// Tieu de can giua, in dam, khong vao muc luc (cho MUC LUC)
function centerTitle(text, size = 28) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 240, after: 240 },
    children: [new TextRun({ text, bold: true, size })],
  });
}
function cell(text, { bold = false, w, fill, align = AlignmentType.LEFT } = {}) {
  return new TableCell({
    width: { size: w, type: WidthType.DXA },
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    verticalAlign: VerticalAlign.CENTER,
    shading: fill ? { fill, type: ShadingType.CLEAR } : undefined,
    children: [new Paragraph({
      alignment: align,
      spacing: { line: 276 },
      children: [new TextRun({ text, bold })],
    })],
  });
}
const B = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const BORDERS = { top: B, bottom: B, left: B, right: B, insideHorizontal: B, insideVertical: B };
function table(headers, rows, widths) {
  const total = widths.reduce((a, b) => a + b, 0);
  const headRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) =>
      cell(h, { bold: true, w: widths[i], fill: "D9E2F3", align: AlignmentType.CENTER })),
  });
  const dataRows = rows.map(r => new TableRow({
    children: r.map((c, i) => cell(c, { w: widths[i], align: i === 0 ? AlignmentType.CENTER : AlignmentType.LEFT })),
  }));
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    borders: BORDERS,
    rows: [headRow, ...dataRows],
  });
}
function emptyRows(n, cols) {
  return Array.from({ length: n }, () => Array(cols).fill(" "));
}

// ---------- noi dung ----------
const CW = 9071; // content width (A4, le trai 3cm phai 2cm)

// ===== TRANG BIA =====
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
    children: [new TextRun({ text: "HỆ THỐNG KHÓA CỬA THÔNG MINH SỬ DỤNG NHẬN DIỆN KHUÔN MẶT, MÃ PIN VÀ THẺ RFID", bold: true, size: 28 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 },
    children: [new TextRun({ text: "Nhóm: ", bold: true }), new TextRun({ text: "<số thứ tự nhóm>", italics: true, color: GREY })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 },
    children: [new TextRun({ text: "Giảng viên hướng dẫn: ", bold: true }), new TextRun({ text: "<tên giảng viên>", italics: true, color: GREY })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240, after: 120 },
    children: [new TextRun({ text: "Danh sách thành viên:", bold: true })] }),
  table(["Mã sinh viên", "Họ và tên", "Lớp"],
    emptyRows(4, 3), [2400, 4271, 2400]),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 720 },
    children: [new TextRun({ text: "Hà Nội, năm 2026", bold: true })] }),
  new Paragraph({ children: [new PageBreak()] }),
];

// ===== MUC LUC =====
const mucluc = [
  centerTitle("MỤC LỤC"),
  new TableOfContents("Muc luc", { hyperlink: true, headingStyleRange: "1-3" }),
  new Paragraph({ spacing: { before: 120 },
    children: [new TextRun({ text: "(Mở file trong Word → bấm chọn mục lục → nhấn F9 → Update entire table để cập nhật số trang.)", italics: true, color: GREY })] }),
  new Paragraph({ children: [new PageBreak()] }),
];

// ===== PHAN CONG CONG VIEC =====
const phancong = [
  h1("PHÂN CÔNG CÔNG VIỆC"),
  table(["Mã SV", "Họ và tên", "Nhiệm vụ"], emptyRows(4, 3), [1800, 2800, 4471]),
  new Paragraph({ children: [new PageBreak()] }),
];

// ===== DANH SACH HINH ANH =====
const dshinh = [
  h1("DANH SÁCH HÌNH ẢNH"),
  table(["STT", "Hình", "Trang"], [
    ["1", "Hình 2.1. Sơ đồ kiến trúc tổng thể của hệ thống", " "],
    ["2", "Hình 3.1. Sơ đồ kết nối mạch mô phỏng trên Wokwi", " "],
    ["3", "Hình 3.2. Mô hình lắp ráp phần cứng thực tế", " "],
    ["4", "Hình 4.1. Lưu đồ thuật toán firmware Arduino", " "],
    ["5", "Hình 4.2. Kết quả nhận diện khuôn mặt trên máy tính", " "],
  ], [900, 6671, 1500]),
  new Paragraph({ children: [new PageBreak()] }),
];

// ===== DANH SACH BANG BIEU =====
const dsbang = [
  h1("DANH SÁCH BẢNG BIỂU"),
  table(["STT", "Bảng biểu", "Trang"], [
    ["1", "Bảng 2.1. Danh sách linh kiện và chức năng", " "],
    ["2", "Bảng 3.1. Sơ đồ phân công chân kết nối", " "],
    ["3", "Bảng 4.1. Giao thức truyền thông giữa máy tính và Arduino", " "],
  ], [900, 6671, 1500]),
  new Paragraph({ children: [new PageBreak()] }),
];

// ===== 1. MO DAU =====
const ch1 = [
  h1("1. Mở đầu"),
  h2("1.1. Lý do chọn đề tài"),
  body("Cùng với sự phát triển của Internet vạn vật (IoT) và nhà thông minh, nhu cầu về một hệ thống kiểm soát ra vào vừa an toàn vừa tiện lợi ngày càng tăng. Các loại khóa cơ truyền thống dễ bị sao chép chìa, còn khóa chỉ dùng một phương thức xác thực lại thiếu linh hoạt khi người dùng quên mã hoặc mất thẻ."),
  body("Xuất phát từ thực tế đó, nhóm chọn đề tài “Hệ thống khóa cửa thông minh” sử dụng đồng thời ba phương thức mở khóa: nhận diện khuôn mặt, mã PIN và thẻ RFID. Đề tài giúp vận dụng tổng hợp kiến thức môn Hệ nhúng (vi điều khiển, cảm biến, cơ cấu chấp hành, giao tiếp nối tiếp) kết hợp với thị giác máy tính, tạo ra một sản phẩm có tính ứng dụng thực tế."),
  h2("1.2. Mục tiêu và phạm vi đề tài"),
  body("Mục tiêu: thiết kế và chế tạo mô hình khóa cửa thông minh điều khiển bằng Arduino UNO, có khả năng mở khóa bằng ba phương thức độc lập, có chức năng đổi mật khẩu và cảnh báo khi truy cập sai."),
  body("Phạm vi thực hiện gồm hai giai đoạn:", { noIndent: false }),
  bullet("Giai đoạn 1 – Mô phỏng: kiểm chứng phần cứng và logic trên phần mềm Wokwi, kết hợp chương trình Python nhận diện khuôn mặt qua webcam của máy tính."),
  bullet("Giai đoạn 2 – Sản phẩm thật: lắp mạch trên breadboard và nạp đúng firmware đã mô phỏng, gắn cơ cấu khóa bằng servo."),
  h2("1.3. Yêu cầu chức năng"),
  bullet("Mở khóa bằng khuôn mặt: máy tính nhận diện khuôn mặt hợp lệ và gửi tín hiệu mở khóa cho Arduino."),
  bullet("Mở khóa bằng mã PIN nhập trên bàn phím keypad 4x4."),
  bullet("Mở khóa bằng thẻ RFID hợp lệ (đối chiếu UID)."),
  bullet("Đổi mật khẩu trực tiếp trên keypad, lưu vào EEPROM để không mất khi mất điện."),
  bullet("Cảnh báo khi nhập sai; nhập sai 3 lần liên tiếp sẽ khóa tạm thời."),
  bullet("Hiển thị trạng thái trên màn hình LCD, báo hiệu bằng LED xanh/đỏ."),
];

// ===== 2. KIEN TRUC HE THONG =====
const ch2 = [
  h1("2. Kiến trúc hệ thống"),
  h2("2.1. Sơ đồ kiến trúc tổng thể"),
  body("Hệ thống gồm hai phần chính: máy tính kèm webcam đảm nhiệm việc nhận diện khuôn mặt, và mạch Arduino UNO đảm nhiệm việc điều khiển khóa cùng các thiết bị ngoại vi. Hai phần trao đổi dữ liệu với nhau qua cổng nối tiếp (Serial)."),
  figure("Hình 2.1. Sơ đồ kiến trúc tổng thể của hệ thống"),
  hint("[Gợi ý: chèn ảnh sơ đồ khối: PC + Webcam → (Serial) → Arduino UNO → Keypad, RFID, LCD, Servo, LED.]"),
  h2("2.2. Nguyên lý hoạt động"),
  body("Arduino UNO là bộ điều khiển trung tâm, liên tục lắng nghe ba nguồn yêu cầu mở khóa: phím bấm từ keypad, thẻ quẹt qua đầu đọc RFID, và ký tự điều khiển gửi từ máy tính. Khi một yêu cầu được xác thực hợp lệ, Arduino quay servo để mở chốt khóa, bật LED xanh và hiển thị “MO CUA” trên LCD; ngược lại sẽ bật LED đỏ và báo từ chối."),
  body("Ở phía máy tính, chương trình Python đọc hình ảnh từ webcam, so khớp khuôn mặt với dữ liệu đã đăng ký; khi nhận đúng người, chương trình gửi ký tự “F” qua Serial để ra lệnh mở khóa."),
  h2("2.3. Danh sách linh kiện và chức năng"),
  body("Các linh kiện chính của hệ thống được liệt kê trong Bảng 2.1.", { noIndent: false }),
  table(["Linh kiện", "Chức năng trong hệ thống"], [
    ["Máy tính + Webcam", "Nhận diện khuôn mặt, gửi tín hiệu mở khóa qua Serial."],
    ["Arduino UNO", "Bộ điều khiển trung tâm, xử lý toàn bộ logic khóa cửa."],
    ["Keypad 4x4", "Nhập mã PIN và thao tác đổi mật khẩu."],
    ["Module RFID RC522", "Đọc UID thẻ/móc khóa để xác thực."],
    ["Màn hình LCD1602 (I2C)", "Hiển thị trạng thái hệ thống."],
    ["Servo SG90", "Đóng/mở chốt khóa (0° = khóa, 90° = mở)."],
    ["LED xanh / đỏ", "Báo hiệu mở khóa thành công / bị từ chối."],
  ], [3000, 6071]),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 },
    children: [new TextRun({ text: "Bảng 2.1. Danh sách linh kiện và chức năng", italics: true })] }),
];

// ===== 3. PHAN CUNG =====
const ch3 = [
  h1("3. Thiết kế và triển khai phần cứng"),
  h2("3.1. Sơ đồ kết nối tổng thể"),
  body("Toàn bộ ngoại vi được kết nối về Arduino UNO theo sơ đồ ở Hình 3.1. Đầu đọc RFID dùng giao tiếp SPI, màn hình LCD dùng giao tiếp I2C, keypad và LED dùng các chân vào/ra số."),
  figure("Hình 3.1. Sơ đồ kết nối mạch mô phỏng trên Wokwi"),
  h3("3.1.1. Khối điều khiển trung tâm"),
  body("Arduino UNO (vi điều khiển ATmega328P) đóng vai trò trung tâm, đọc tín hiệu từ các khối nhập liệu, xử lý logic xác thực và điều khiển các khối chấp hành."),
  h3("3.1.2. Khối nhập liệu"),
  body("Gồm bàn phím keypad 4x4 (nhập mã PIN) và module RFID RC522 (đọc UID thẻ qua giao tiếp SPI ở các chân SDA, SCK, MOSI, MISO, RST)."),
  h3("3.1.3. Khối hiển thị và chấp hành"),
  body("Gồm màn hình LCD1602 giao tiếp I2C (hiển thị trạng thái), servo SG90 (cơ cấu khóa) và hai đèn LED xanh/đỏ báo hiệu."),
  h2("3.2. Bảng phân công chân kết nối"),
  table(["Khối", "Chân Arduino UNO"], [
    ["RFID RC522: RST / SDA / MOSI / MISO / SCK", "D9 / D10 / D11 / D12 / D13 (+3.3V, GND)"],
    ["Keypad – hàng R1–R4", "D2, D3, D4, D5"],
    ["Keypad – cột C1–C4", "D6, D7, D8, A0"],
    ["LCD1602 I2C: SDA / SCL", "A4 / A5 (+5V, GND)"],
    ["Servo SG90 (chân tín hiệu)", "A1 (+5V, GND)"],
    ["LED xanh / LED đỏ", "A2 / A3 (qua điện trở 220Ω)"],
  ], [5000, 4071]),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 },
    children: [new TextRun({ text: "Bảng 3.1. Sơ đồ phân công chân kết nối", italics: true })] }),
  h2("3.3. Lắp ráp và mô phỏng"),
  body("Mạch được mô phỏng trên Wokwi để kiểm chứng trước khi lắp thật. Khi triển khai phần cứng thực tế, servo được cấp nguồn 5V riêng và nối chung GND với Arduino nhằm tránh sụt áp gây reset vi điều khiển."),
  figure("Hình 3.2. Mô hình lắp ráp phần cứng thực tế"),
  hint("[Gợi ý: chèn ảnh chụp mạch thật trên breadboard / mô hình cửa ở Giai đoạn 2.]"),
];

// ===== 4. PHAN MEM =====
const ch4 = [
  h1("4. Thiết kế và triển khai phần mềm"),
  h2("4.1. Firmware trên Arduino"),
  body("Firmware được lập trình bằng Arduino IDE. Trong vòng lặp chính, chương trình lần lượt kiểm tra ba nguồn mở khóa (Serial, keypad, RFID) theo cơ chế không chặn (non-blocking)."),
  figure("Hình 4.1. Lưu đồ thuật toán firmware Arduino"),
  hint("[Gợi ý: chèn lưu đồ: bắt đầu → khóa cửa → vòng lặp kiểm tra Face/PIN/Thẻ → hợp lệ? → mở khóa/từ chối.]"),
  h3("4.1.1. Xử lý mã PIN và chức năng đổi mật khẩu"),
  body("Người dùng nhập mã PIN trên keypad, bấm “#” để xác nhận và “*” để xóa. Chức năng đổi mật khẩu được kích hoạt bằng phím “B”: hệ thống yêu cầu nhập mã cũ, sau đó nhập mã mới (tối thiểu 4 chữ số) và nhập lại để xác nhận. Mã mới được lưu vào bộ nhớ EEPROM của vi điều khiển nên không bị mất khi tắt nguồn; một byte đánh dấu (magic byte) được dùng để nhận biết EEPROM đã được khởi tạo hay chưa."),
  h3("4.1.2. Xử lý thẻ RFID"),
  body("Khi có thẻ được quẹt, Arduino đọc mã định danh UID của thẻ, in ra Serial để tiện ghi nhật ký, rồi đối chiếu với danh sách UID được phép. Nếu trùng khớp thì mở khóa, ngược lại thì từ chối."),
  h3("4.1.3. Giao tiếp Serial với máy tính"),
  body("Arduino nhận ký tự “F” từ máy tính để mở khóa bằng khuôn mặt, đồng thời gửi ngược lại các dòng nhật ký (LOG) để máy tính theo dõi trạng thái."),
  h2("4.2. Chương trình nhận diện khuôn mặt"),
  body("Chương trình viết bằng Python, sử dụng thư viện OpenCV với thuật toán LBPH (Local Binary Patterns Histograms) để nhận diện khuôn mặt mà không cần thư viện dlib."),
  h3("4.2.1. Đăng ký và huấn luyện khuôn mặt"),
  body("Mỗi người dùng được chụp khoảng 40 ảnh khuôn mặt từ webcam và lưu vào thư mục dữ liệu. Chương trình phát hiện khuôn mặt bằng bộ phân loại Haar Cascade, chuẩn hóa kích thước rồi huấn luyện mô hình LBPH."),
  h3("4.2.2. Nhận diện và gửi tín hiệu mở khóa"),
  body("Khi nhận diện đúng người dùng đã đăng ký trong nhiều khung hình liên tiếp (để chống nhận nhầm), chương trình gửi ký tự “F” qua Serial tới Arduino để mở khóa. Ngưỡng so khớp được tinh chỉnh để cân bằng giữa độ chính xác và khả năng chống nhận nhầm."),
  figure("Hình 4.2. Kết quả nhận diện khuôn mặt trên máy tính"),
  h2("4.3. Giao thức truyền thông giữa máy tính và Arduino"),
  table(["Tín hiệu", "Hướng", "Ý nghĩa"], [
    ["F", "PC → Arduino", "Khuôn mặt hợp lệ, yêu cầu mở khóa."],
    ["LOG:UNLOCK:<nguồn>", "Arduino → PC", "Đã mở khóa (FACE/CODE/CARD/EXIT)."],
    ["LOG:DENY:<nguồn>", "Arduino → PC", "Từ chối truy cập."],
    ["LOG:UID:<mã>", "Arduino → PC", "UID của thẻ vừa quẹt."],
    ["LOG:LOCKOUT", "Arduino → PC", "Khóa tạm do sai quá 3 lần."],
    ["LOG:PINCHANGED", "Arduino → PC", "Đã đổi mật khẩu thành công."],
  ], [2600, 2200, 4271]),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 },
    children: [new TextRun({ text: "Bảng 4.1. Giao thức truyền thông giữa máy tính và Arduino", italics: true })] }),
];

// ===== 5. KET LUAN =====
const ch5 = [
  h1("5. Kết luận"),
  h2("5.1. Kết quả đạt được"),
  bullet("Xây dựng được mô hình khóa cửa thông minh mở bằng ba phương thức: khuôn mặt, mã PIN và thẻ RFID."),
  bullet("Thực hiện thành công chức năng đổi mật khẩu lưu EEPROM và cơ chế khóa tạm khi nhập sai nhiều lần."),
  bullet("Kiểm chứng hệ thống qua mô phỏng Wokwi kết hợp nhận diện khuôn mặt thời gian thực trên máy tính."),
  h2("5.2. Hạn chế"),
  bullet("Nhận diện khuôn mặt 2D có thể bị qua mặt bằng ảnh in; độ chính xác phụ thuộc điều kiện ánh sáng."),
  bullet("Việc nhận diện phải chạy trên máy tính vì Arduino UNO không đủ năng lực xử lý và không có camera."),
  h2("5.3. Hướng phát triển"),
  bullet("Bổ sung cơ chế chống giả mạo (liveness): yêu cầu chớp mắt hoặc quay đầu."),
  bullet("Chuyển sang ESP32-CAM hoặc Raspberry Pi để thiết bị hoạt động độc lập, không cần máy tính."),
  bullet("Thêm module vân tay, kết nối ứng dụng điện thoại và lưu nhật ký ra vào."),
];

// ===== PHU LUC =====
const phuluc = [
  h1("PHỤ LỤC"),
  body("Phụ lục A. Mã nguồn firmware Arduino (sketch.ino).", { noIndent: false }),
  body("Phụ lục B. Mã nguồn chương trình nhận diện khuôn mặt (Python: face_engine.py, enroll_face.py, test_face.py, faceid_bridge.py).", { noIndent: false }),
  hint("[Gợi ý: dán mã nguồn vào đây hoặc ghi đường dẫn kho lưu trữ/Google Drive chứa mã nguồn.]"),
];

// ===== TAI LIEU THAM KHAO =====
function ref(num, runs) {
  return new Paragraph({ spacing: { line: 360, after: 60 },
    children: [new TextRun({ text: `[${num}]. ` }), ...runs] });
}
function link(text, url) {
  return new ExternalHyperlink({ link: url, children: [new TextRun({ text: url, style: "Hyperlink" })] });
}
const tltk = [
  h1("TÀI LIỆU THAM KHẢO"),
  ref(1, [new TextRun("Arduino, “Arduino UNO Rev3 – Documentation”, "), link("", "https://docs.arduino.cc"), new TextRun(" [truy cập tháng 6/2026].")]),
  ref(2, [new TextRun("OpenCV, “Face Recognition with OpenCV (LBPH)”, "), link("", "https://docs.opencv.org"), new TextRun(" [truy cập tháng 6/2026].")]),
  ref(3, [new TextRun("Wokwi, “Wokwi – Online ESP32, STM32, Arduino Simulator”, "), link("", "https://docs.wokwi.com"), new TextRun(" [truy cập tháng 6/2026].")]),
  ref(4, [new TextRun("NXP Semiconductors, “MFRC522 – Standard performance MIFARE and NTAG frontend”, Datasheet, 2016.")]),
  ref(5, [new TextRun("Tên tác giả, tên tài liệu, nhà xuất bản, năm xuất bản.")]),
];

// ---------- document ----------
const doc = new Document({
  creator: "FaceID Door - BTL He nhung",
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
        children: [new TextRun({ text: "" }), new TextRun({ children: [PageNumber.CURRENT] })],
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
  fs.writeFileSync("Bao_cao_BTL_He_nhung.docx", buf);
  console.log("Da tao Bao_cao_BTL_He_nhung.docx");
});

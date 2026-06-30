"""
CAU NOI FaceID -> KHOA CUA (Arduino)              [Ban OpenCV LBPH]
-------------------------------------------------------------------
- Nhan dien khuon mat qua webcam bang OpenCV LBPH (KHONG can dlib)
- Khi nhan dung mat -> gui ky tu 'F' qua Serial toi Arduino
  (mo phong Wokwi qua RFC2217, hoac board that qua cong COM)

CAI DAT:
    pip install opencv-contrib-python numpy pyserial

CHUAN BI KHUON MAT:
    python enroll_face.py <ten>      -> chup ~40 anh vao known_faces/<ten>/
    (Kiem tra bang: python test_face.py  truoc khi noi voi Arduino)

CHAY:
    GIAI DOAN 1 (Wokwi VS Code):   PORT = "rfc2217://localhost:4000"
    GIAI DOAN 2 (phan cung that):   PORT = "COM5"  (Windows)  /  "/dev/ttyUSB0" (Linux)
"""

import time
import cv2
import serial
from face_engine import train_recognizer, detect_faces, normalize_face, open_camera

# ---------------- CAU HINH ----------------
PORT          = "rfc2217://localhost:4000"   # <-- Phase 2: doi sang "COM5" / "/dev/ttyUSB0"
BAUD          = 115200
THRESHOLD     = 70.0     # conf <= THRESHOLD = nhan ra (LBPH: nho hon = giong hon)
REQUIRED_HITS = 5        # so khung khop lien tiep moi mo (chong nhan nham)
COOLDOWN      = 8        # giay nghi sau moi lan mo
CAM_INDEX     = 0


def open_serial(port, baud):
    """Mo cong Serial: ho tro ca RFC2217 (Wokwi) lan cong COM that."""
    if port.startswith("rfc2217://"):
        return serial.serial_for_url(port, baudrate=baud, timeout=0)
    return serial.Serial(port, baud, timeout=0)


def main():
    recognizer, id2name, detector = train_recognizer()
    if recognizer is None:
        print("Chua co du lieu trong 'known_faces/'. Chay 'python enroll_face.py <ten>' truoc.")
        return

    ser = open_serial(PORT, BAUD)
    print(f"[OK] Da ket noi Arduino qua {PORT}")
    time.sleep(2)

    cap = open_camera(CAM_INDEX)
    if not cap.isOpened():
        print("Khong mo duoc webcam. Thu doi CAM_INDEX = 1, hoac dong app dang chiem camera.")
        return
    hits = 0
    last_unlock = 0.0

    while True:
        ret, frame = cap.read()
        if not ret:
            print("Khong doc duoc webcam.")
            break

        # Doc nhat ky tu Arduino (neu co)
        try:
            line = ser.readline().decode(errors="ignore").strip()
            if line:
                print("ARDUINO >>", line)
        except Exception:
            pass

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        matched_name = None
        for box in detect_faces(gray, detector):
            face = normalize_face(gray, box)
            label, conf = recognizer.predict(face)
            if conf <= THRESHOLD:
                matched_name = id2name.get(label, "?")
                x, y, w, h = box
                cv2.rectangle(frame, (x, y), (x + w, y + h), (0, 255, 0), 2)
                cv2.putText(frame, f"{matched_name} ({conf:.0f})", (x, y - 10),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)

        now = time.time()
        if matched_name and (now - last_unlock > COOLDOWN):
            hits += 1
            if hits >= REQUIRED_HITS:
                ser.write(b'F')                          # gui lenh mo khoa
                print(f"[UNLOCK] Khuon mat: {matched_name} -> gui 'F'")
                last_unlock = now
                hits = 0
        else:
            hits = 0

        cv2.imshow("FaceID - Smart Lock (nhan 'q' de thoat)", frame)
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    cap.release()
    cv2.destroyAllWindows()
    ser.close()


if __name__ == "__main__":
    main()

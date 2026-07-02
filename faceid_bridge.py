"""
CAU NOI FaceID -> KHOA CUA (Arduino)     [Ban OpenCV LBPH + Liveness chop mat]
------------------------------------------------------------------------------
- Nhan dien khuon mat qua webcam (OpenCV LBPH, KHONG can dlib)
- LIVENESS: bat buoc nguoi dung CHOP MAT it nhat 1 lan -> chong anh in, anh tu dien thoai
- Khi nhan ra mat hop le VA da chop mat -> gui "F:<ten>" qua Serial
- Ghi access.log moi su kien (LOG:* tu Arduino + TIME, BLINK_OK, UNLOCK_SENT)

CAI DAT:
    pip install opencv-contrib-python numpy pyserial

CHUAN BI KHUON MAT:
    python enroll_face.py <ten>          (chup 40 anh)

CHAY:
    GIAI DOAN 1 (Wokwi VS Code):   PORT = "rfc2217://localhost:4000"
    GIAI DOAN 2 (phan cung that):  PORT = "COM5"  (Windows)
"""

import time
import datetime as dt
import cv2
import serial
from face_engine import (
    train_recognizer, detect_faces, normalize_face,
    open_camera, BlinkDetector
)

# ---------------- CAU HINH ----------------
PORT          = "rfc2217://localhost:4000"
BAUD          = 115200
THRESHOLD     = 70.0     # conf <= THRESHOLD = nhan ra (LBPH: nho hon = giong hon)
REQUIRED_HITS = 5        # so khung nhan ra lien tiep TRUOC khi yeu cau chop mat
LIVENESS_WINDOW_S = 8    # phai chop mat trong vong N giay sau khi nhan dien on dinh
COOLDOWN      = 8        # giay nghi sau moi lan mo
CAM_INDEX     = 0
LOG_FILE      = "access.log"


def open_serial(port, baud):
    if port.startswith("rfc2217://"):
        return serial.serial_for_url(port, baudrate=baud, timeout=0)
    return serial.Serial(port, baud, timeout=0)


def log(line, also_print=True):
    ts = dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    msg = f"[{ts}] {line}"
    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(msg + "\n")
    if also_print:
        print(msg)


def main():
    recognizer, id2name, detector = train_recognizer()
    if recognizer is None:
        print("Chua co du lieu trong 'known_faces/'. Chay 'python enroll_face.py <ten>' truoc.")
        return

    ser = open_serial(PORT, BAUD)
    log(f"START bridge connected={PORT}")
    time.sleep(2)

    cap = open_camera(CAM_INDEX)
    if not cap.isOpened():
        log("FAIL webcam khong mo duoc"); return

    blink = BlinkDetector()
    hits = 0
    last_unlock = 0.0
    waiting_blink_since = 0.0    # > 0 khi dang cho nguoi dung chop mat
    pending_name = None

    while True:
        ret, frame = cap.read()
        if not ret:
            log("FAIL doc webcam"); break

        # Doc nhat ky tu Arduino
        try:
            line = ser.readline().decode(errors="ignore").strip()
            if line:
                log(f"ARDUINO {line}")
        except Exception:
            pass

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        boxes = list(detect_faces(gray, detector))
        matched_name = None
        face_gray = None
        face_box = None

        for box in boxes:
            face_gray = normalize_face(gray, box)
            label, conf = recognizer.predict(face_gray)
            if conf <= THRESHOLD:
                matched_name = id2name.get(label, "?")
                face_box = box
                break

        now = time.time()
        cooling = (now - last_unlock) <= COOLDOWN
        status_text = ""
        color = (0, 0, 255)

        if matched_name and not cooling:
            # Da nhan ra mat, dem hits, sau do BAT BUOC chop mat
            if waiting_blink_since == 0.0:
                hits += 1
                status_text = f"{matched_name} ({hits}/{REQUIRED_HITS})"
                color = (0, 200, 255)
                if hits >= REQUIRED_HITS:
                    blink.reset()
                    waiting_blink_since = now
                    pending_name = matched_name
                    log(f"LIVENESS yeu cau chop mat cho '{matched_name}'")
            else:
                # Dang trong giai doan cho chop mat
                # Lay vung khuon mat cho blink detector
                x, y, w, h = face_box
                roi = gray[y:y + h, x:x + w]
                eyes_open, blinks = blink.update(roi)
                remaining = LIVENESS_WINDOW_S - (now - waiting_blink_since)
                status_text = f"CHOP MAT ({blinks}/1)  con {remaining:.0f}s"
                color = (0, 255, 255)

                if blinks >= 1:
                    payload = f"F:{pending_name}\n".encode("ascii", errors="ignore")
                    ser.write(payload)
                    log(f"UNLOCK_SENT face='{pending_name}' blinks={blinks}")
                    last_unlock = now
                    hits = 0
                    waiting_blink_since = 0.0
                    pending_name = None
                elif remaining <= 0:
                    log(f"LIVENESS FAIL '{pending_name}' khong chop mat trong {LIVENESS_WINDOW_S}s -> nghi ngo ANH GIA")
                    hits = 0
                    waiting_blink_since = 0.0
                    pending_name = None

            if face_box is not None:
                x, y, w, h = face_box
                cv2.rectangle(frame, (x, y), (x + w, y + h), color, 2)
                cv2.putText(frame, status_text, (x, max(0, y - 10)),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)
        else:
            # Mat khuon mat khoi khung -> reset chuoi
            hits = 0
            if waiting_blink_since > 0 and now - waiting_blink_since > LIVENESS_WINDOW_S:
                waiting_blink_since = 0.0
                pending_name = None

        cv2.putText(frame, "FaceID + Liveness  - 'q' de thoat", (10, 20),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
        cv2.imshow("FaceID Bridge", frame)
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    cap.release()
    cv2.destroyAllWindows()
    ser.close()
    log("STOP bridge")


if __name__ == "__main__":
    main()

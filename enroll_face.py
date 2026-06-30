"""
DANG KY KHUON MAT TU WEBCAM (cho ban OpenCV LBPH)
--------------------------------------------------
Chup ~40 anh khuon mat cua ban tu webcam -> luu vao known_faces/<ten>/
LBPH nhan dien chinh xac hon nhieu khi co nhieu anh (thay vi 1 anh tinh).

CHAY:
    python enroll_face.py an          # 'an' = ten nguoi (khong dau, khong cach)
    python enroll_face.py             # se hoi ten

Meo: trong luc chup, hoi xoay/nghieng dau, thay doi bieu cam mot chut
de mau da dang -> nhan dien on dinh hon. Nhan 'q' de dung som.
"""

import os
import sys
import cv2
from face_engine import KNOWN_DIR, get_detector, detect_faces, FACE_SIZE, open_camera

NUM_SAMPLES = 40          # so anh muon chup
CAM_INDEX   = 0           # doi thanh 1 neu webcam khong mo


def main():
    name = sys.argv[1] if len(sys.argv) > 1 else input("Ten nguoi (khong dau): ").strip()
    if not name:
        print("Chua nhap ten."); return

    out_dir = os.path.join(KNOWN_DIR, name)
    os.makedirs(out_dir, exist_ok=True)

    detector = get_detector()
    cap = open_camera(CAM_INDEX)
    if not cap.isOpened():
        print("Khong mo duoc webcam. Thu doi CAM_INDEX = 1."); return

    print(f"Dang chup vao '{out_dir}'. Nhin vao camera, di chuyen dau nhe nhang.")
    count = 0
    while count < NUM_SAMPLES:
        ok, frame = cap.read()
        if not ok:
            print("Khong doc duoc webcam."); break

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        boxes = detect_faces(gray, detector)

        if len(boxes) > 0:
            box = max(boxes, key=lambda b: b[2] * b[3])
            x, y, w, h = box
            face = cv2.equalizeHist(cv2.resize(gray[y:y + h, x:x + w], FACE_SIZE))
            count += 1
            cv2.imwrite(os.path.join(out_dir, f"{count:03d}.jpg"), face)
            cv2.rectangle(frame, (x, y), (x + w, y + h), (0, 255, 0), 2)
            cv2.putText(frame, f"Da chup {count}/{NUM_SAMPLES}", (x, y - 10),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)

        cv2.imshow("Dang ky khuon mat - nhan 'q' de dung", frame)
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    cap.release()
    cv2.destroyAllWindows()
    print(f"[OK] Da luu {count} anh vao {out_dir}. Gio chay test_face.py de kiem tra.")


if __name__ == "__main__":
    main()

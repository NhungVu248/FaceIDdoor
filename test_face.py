"""
TEST FaceID (doc lap - KHONG can Arduino/Wokwi)   [Ban OpenCV LBPH]
-------------------------------------------------------------------
Muc dich: kiem tra webcam co nhan dung mat ban khong, va tinh chinh nguong THRESHOLD.
KHONG can dlib / face_recognition. Chi can: pip install opencv-contrib-python numpy

CHUAN BI:
    1. Chay:  python enroll_face.py <ten>     -> chup ~40 anh vao known_faces/<ten>/
       (hoac bo 1 anh chan dung known_faces/<ten>.jpg, nhung kem chinh xac hon)

CHAY:
    python test_face.py        (nhan 'q' de thoat)

DOC KET QUA:
    - Khung XANH + ten       = nhan ra  (conf <= THRESHOLD)
    - Khung DO  + "Khong ro"  = khong khop
    - Console in 'conf' moi khung. LBPH: conf CANG NHO CANG GIONG (0 = trung khop tuyet doi).
      Xem gia tri conf khi mat BAN o trong khung, va khi NGUOI LA o trong khung,
      roi chon THRESHOLD nam giua hai vung do (vd mat ban ~40, nguoi la ~90 -> de 65).
"""

import cv2
from face_engine import train_recognizer, detect_faces, normalize_face, open_camera

THRESHOLD = 70.0        # conf <= THRESHOLD thi coi la nhan ra. Chinh theo console.
CAM_INDEX = 0           # doi thanh 1 neu webcam khong mo

recognizer, id2name, detector = train_recognizer()
if recognizer is None:
    print("Chua co du lieu trong 'known_faces/'. Chay 'python enroll_face.py <ten>' truoc.")
    raise SystemExit

cap = open_camera(CAM_INDEX)
if not cap.isOpened():
    print("Khong mo duoc webcam. Thu doi CAM_INDEX = 1, hoac dong app dang chiem camera.")
    raise SystemExit
print("Dang chay... dua mat truoc webcam. Nhan 'q' de thoat.")

while True:
    ok, frame = cap.read()
    if not ok:
        print("Khong doc duoc webcam (thu doi CAM_INDEX = 1).")
        break

    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    for box in detect_faces(gray, detector):
        face = normalize_face(gray, box)
        label, conf = recognizer.predict(face)          # conf nho = giong
        recognized = conf <= THRESHOLD
        name = id2name.get(label, "?") if recognized else "Khong ro"
        color = (0, 255, 0) if recognized else (0, 0, 255)

        x, y, w, h = box
        cv2.rectangle(frame, (x, y), (x + w, y + h), color, 2)
        cv2.putText(frame, f"{name} ({conf:.0f})", (x, y - 10),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)
        print(f"{name:12s} conf={conf:.1f}")

    cv2.imshow("Test FaceID (OpenCV) - nhan 'q' de thoat", frame)
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()

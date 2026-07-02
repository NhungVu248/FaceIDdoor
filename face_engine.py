"""
ENGINE NHAN DIEN KHUON MAT (OpenCV LBPH - KHONG can dlib)
---------------------------------------------------------
Dung chung cho enroll_face.py, test_face.py, faceid_bridge.py.
Chi can:  pip install opencv-contrib-python numpy

Du lieu khuon mat dat trong thu muc known_faces/ theo 1 trong 2 kieu:
  (A) Moi nguoi 1 thu muc nhieu anh  (KHUYEN NGHI - chinh xac hon):
        known_faces/an/001.jpg, 002.jpg, ...
        known_faces/binh/001.jpg, ...
      -> Dung enroll_face.py de tu dong chup ~40 anh tu webcam.
  (B) Moi nguoi 1 anh chan dung:
        known_faces/an.jpg
        known_faces/binh.png
      -> Tien nhung kem chinh xac hon kieu (A).
"""

import os
import glob
import cv2
import numpy as np

KNOWN_DIR  = "known_faces"
FACE_SIZE  = (200, 200)                                   # kich thuoc chuan hoa khuon mat
CASCADE_PATH     = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
EYE_CASCADE_PATH = cv2.data.haarcascades + "haarcascade_eye_tree_eyeglasses.xml"
IMG_EXT    = (".jpg", ".jpeg", ".png", ".bmp")


def open_camera(index=0):
    """
    Mo webcam ON DINH tren Windows: ep dung backend DirectShow (CAP_DSHOW)
    -> tranh loi cap.read() bi treo / cua so khong hien (backend MSMF mac dinh hay don).
    """
    cap = cv2.VideoCapture(index, cv2.CAP_DSHOW)
    if not cap.isOpened():                         # phong khi DSHOW khong co -> thu mac dinh
        cap = cv2.VideoCapture(index)
    return cap


def get_detector():
    """Bo phat hien khuon mat Haar cascade (co san trong OpenCV)."""
    det = cv2.CascadeClassifier(CASCADE_PATH)
    if det.empty():
        raise RuntimeError("Khong nap duoc Haar cascade: " + CASCADE_PATH)
    return det


def get_eye_detector():
    """Bo phat hien mat (cho liveness chop mat). Co san trong OpenCV."""
    det = cv2.CascadeClassifier(EYE_CASCADE_PATH)
    if det.empty():
        raise RuntimeError("Khong nap duoc eye cascade: " + EYE_CASCADE_PATH)
    return det


class BlinkDetector:
    """
    Phat hien chop mat bang Haar eye cascade (KHONG can dlib/mediapipe).
    Y tuong: trong vung khuon mat (nua tren), dem so mat phat hien duoc moi khung.
      - 'mat mo'   = phat hien >= 1 mat
      - 'mat dong' = lien tiep CLOSED_FRAMES_TO_TRIGGER khung khong thay mat
      - 1 cai 'chop' = chuyen tu mo -> dong -> mo trong tong cong < BLINK_MAX_FRAMES
    Anh in/anh tu dien thoai khong chop -> blink_count = 0 -> KHONG mo khoa.
    """
    CLOSED_FRAMES_TO_TRIGGER = 2     # >=2 khung khong thay mat = nham mat
    BLINK_MAX_FRAMES         = 8     # tong khung chop mat khong qua 8 (~0.3s)

    def __init__(self):
        self.eye_det = get_eye_detector()
        self.reset()

    def reset(self):
        self.state = "OPEN"              # OPEN / CLOSED
        self.closed_count = 0
        self.blink_count = 0
        self.frames_in_blink = 0

    def update(self, gray_face_roi):
        """Cap nhat 1 khung. Tra ve (eyes_open: bool, blink_count: int)."""
        # Chi xet nua tren khuon mat de tranh nham voi mui/mieng
        h, w = gray_face_roi.shape[:2]
        upper = gray_face_roi[: int(h * 0.6), :]
        eyes = self.eye_det.detectMultiScale(upper, scaleFactor=1.1, minNeighbors=5,
                                             minSize=(int(w*0.1), int(w*0.1)))
        eyes_open = len(eyes) >= 1

        if eyes_open:
            if self.state == "CLOSED" and self.frames_in_blink <= self.BLINK_MAX_FRAMES:
                self.blink_count += 1                # ket thuc 1 chop hop le
            self.state = "OPEN"
            self.closed_count = 0
            self.frames_in_blink = 0
        else:
            self.closed_count += 1
            if self.state == "OPEN" and self.closed_count >= self.CLOSED_FRAMES_TO_TRIGGER:
                self.state = "CLOSED"
                self.frames_in_blink = self.closed_count
            elif self.state == "CLOSED":
                self.frames_in_blink += 1

        return eyes_open, self.blink_count


def detect_faces(gray, detector):
    """Tra ve list (x, y, w, h) cac khuon mat trong anh xam."""
    return detector.detectMultiScale(
        gray, scaleFactor=1.2, minNeighbors=5, minSize=(80, 80)
    )


def normalize_face(gray, box):
    """Cat khuon mat theo box, resize chuan + can bang sang."""
    x, y, w, h = box
    crop = gray[y:y + h, x:x + w]
    crop = cv2.resize(crop, FACE_SIZE)
    return cv2.equalizeHist(crop)


def _iter_person_images(folder):
    """
    Sinh (ten_nguoi, duong_dan_anh) cho ca 2 kieu thu muc (A) va (B).
    """
    for entry in sorted(os.listdir(folder)):
        full = os.path.join(folder, entry)
        if os.path.isdir(full):                          # kieu (A): thu muc/nguoi
            for img in sorted(glob.glob(os.path.join(full, "*"))):
                if img.lower().endswith(IMG_EXT):
                    yield entry, img
        elif entry.lower().endswith(IMG_EXT):            # kieu (B): 1 anh / nguoi
            name = os.path.splitext(entry)[0]
            yield name, full


def load_dataset(folder=KNOWN_DIR):
    """
    Doc toan bo anh, phat hien + chuan hoa khuon mat.
    Tra ve: faces(list anh xam), labels(list int), id2name(dict id->ten).
    """
    detector = get_detector()
    faces, labels, id2name, name2id = [], [], {}, {}

    for name, img_path in _iter_person_images(folder):
        img = cv2.imread(img_path, cv2.IMREAD_GRAYSCALE)
        if img is None:
            print(f"[!] Khong doc duoc anh: {img_path}")
            continue

        boxes = detect_faces(img, detector)
        if len(boxes) == 0:
            # Anh chan dung sat mat co the khong detect duoc -> dung ca anh
            face = cv2.equalizeHist(cv2.resize(img, FACE_SIZE))
        else:
            box = max(boxes, key=lambda b: b[2] * b[3])  # khuon mat lon nhat
            face = normalize_face(img, box)

        if name not in name2id:
            new_id = len(name2id)
            name2id[name] = new_id
            id2name[new_id] = name
        faces.append(face)
        labels.append(name2id[name])

    return faces, labels, id2name


def train_recognizer(folder=KNOWN_DIR):
    """
    Huan luyen LBPH tu thu muc known_faces/.
    Tra ve: recognizer, id2name, detector. None neu khong co du lieu.
    """
    faces, labels, id2name = load_dataset(folder)
    if not faces:
        return None, {}, get_detector()

    recognizer = cv2.face.LBPHFaceRecognizer_create()
    recognizer.train(faces, np.array(labels))

    # Thong ke so anh moi nguoi
    counts = {}
    for lab in labels:
        counts[id2name[lab]] = counts.get(id2name[lab], 0) + 1
    for name, n in counts.items():
        print(f"[+] Da nap '{name}': {n} anh")

    return recognizer, id2name, get_detector()

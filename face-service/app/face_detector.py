
import cv2
import numpy as np


def detect_faces(image_bytes: bytes):
    """
    Detect faces in an uploaded image.
    Returns face detection information.
    """

    if not image_bytes:
        return {
            "success": False,
            "message": "Empty image file",
            "faces_detected": 0
        }

    image_array = cv2.imdecode(
        np.frombuffer(image_bytes, dtype=np.uint8),
        cv2.IMREAD_COLOR
    )

    if image_array is None:
        return {
            "success": False,
            "message": "Invalid image file",
            "faces_detected": 0
        }

    gray_image = cv2.cvtColor(
        image_array,
        cv2.COLOR_BGR2GRAY
    )

    face_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades
        + "haarcascade_frontalface_default.xml"
    )

    faces = face_cascade.detectMultiScale(
        gray_image,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(60, 60)
    )

    return {
        "success": True,
        "message": "Face detection completed",
        "faces_detected": len(faces),
        "face_locations": [
            {
                "x": int(x),
                "y": int(y),
                "width": int(w),
                "height": int(h)
            }
            for (x, y, w, h) in faces
        ]
    }

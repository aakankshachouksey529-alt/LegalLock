import cv2
import numpy as np
from deepface import DeepFace


def verify_faces(image1_bytes: bytes, image2_bytes: bytes):
    """
    Compare two uploaded face images.
    The returned match_score is a threshold-relative score,
    NOT a probability that two faces belong to the same person.
    """

    if not image1_bytes or not image2_bytes:
        return {
            "success": False,
            "message": "Both images are required"
        }

    try:
        image1 = cv2.imdecode(
            np.frombuffer(image1_bytes, dtype=np.uint8),
            cv2.IMREAD_COLOR
        )

        image2 = cv2.imdecode(
            np.frombuffer(image2_bytes, dtype=np.uint8),
            cv2.IMREAD_COLOR
        )

        if image1 is None or image2 is None:
            return {
                "success": False,
                "message": "Invalid image file"
            }

        result = DeepFace.verify(
            img1_path=image1,
            img2_path=image2,
            model_name="Facenet512",
            detector_backend="opencv",
            distance_metric="cosine",
            enforce_detection=True
        )

        distance = float(result["distance"])
        threshold = float(result["threshold"])

        if not np.isfinite(distance) or not np.isfinite(threshold) or threshold <= 0:
            raise ValueError("Invalid face comparison metrics")

        match_score = max(
            0.0,
            min(100.0, ((threshold - distance) / threshold) * 100.0)
        )

        verified = bool(result["verified"])

        return {
            "success": True,
            "verified": verified,
            "model": "Facenet512",
            "distance": round(distance, 6),
            "threshold": round(threshold, 6),
            "match_score": round(match_score, 2),
            "message": (
                "Faces matched successfully"
                if verified
                else "Faces do not match"
            )
        }

    except Exception:
        return {
            "success": False,
            "message": "Face verification could not be completed"
        }

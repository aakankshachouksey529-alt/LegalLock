import cv2
import numpy as np

from fastapi import FastAPI, UploadFile, File, HTTPException

from app.face_detector import detect_faces
from app.face_recognition import verify_faces


app = FastAPI(
    title="LegalLock Face Verification Service",
    description="LegalLock Face Detection and Recognition API",
    version="1.0.0"
)

MAX_IMAGE_SIZE = 5 * 1024 * 1024

ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp"
}


async def read_valid_image(upload: UploadFile) -> bytes:
    content_type = (upload.content_type or "").lower()

    if content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Only JPEG, PNG and WebP images are supported"
        )

    image_bytes = await upload.read(MAX_IMAGE_SIZE + 1)

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="Empty image file"
        )

    if len(image_bytes) > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image file exceeds the 5 MB limit"
        )

    decoded = cv2.imdecode(
        np.frombuffer(image_bytes, dtype=np.uint8),
        cv2.IMREAD_COLOR
    )

    if decoded is None:
        raise HTTPException(
            status_code=400,
            detail="Invalid image file"
        )

    return image_bytes


@app.get("/")
def home():
    return {
        "message": "LegalLock Face Verification Service is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "face-verification"
    }


@app.post("/detect-face")
async def detect_face(file: UploadFile = File(...)):
    image_bytes = await read_valid_image(file)
    result = detect_faces(image_bytes)

    if not result.get("success"):
        raise HTTPException(
            status_code=400,
            detail="Face detection could not be completed"
        )

    return result


@app.post("/verify-face")
async def verify_face(
    file1: UploadFile = File(...),
    file2: UploadFile = File(...)
):
    image1_bytes = await read_valid_image(file1)
    image2_bytes = await read_valid_image(file2)

    result = verify_faces(image1_bytes, image2_bytes)

    if not result.get("success"):
        raise HTTPException(
            status_code=400,
            detail=result.get("message", "Face verification failed")
        )

    return result

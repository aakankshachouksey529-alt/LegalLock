from fastapi.testclient import TestClient

from app.face_detector import detect_faces
from app.face_recognition import verify_faces
from app.main import app


client = TestClient(app)


def test_detector_rejects_invalid_image():
    result = detect_faces(b"not-an-image")
    assert result["success"] is False
    assert result["faces_detected"] == 0


def test_detector_rejects_empty_image():
    result = detect_faces(b"")
    assert result["success"] is False
    assert result["faces_detected"] == 0


def test_face_verification_rejects_invalid_images():
    result = verify_faces(b"invalid-image-1", b"invalid-image-2")
    assert result["success"] is False


def test_face_verification_rejects_empty_images():
    result = verify_faces(b"", b"")
    assert result["success"] is False


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_detect_endpoint_rejects_unsupported_file_type():
    response = client.post(
        "/detect-face",
        files={"file": ("test.txt", b"some text", "text/plain")}
    )
    assert response.status_code == 415


def test_detect_endpoint_rejects_empty_image():
    response = client.post(
        "/detect-face",
        files={"file": ("empty.jpg", b"", "image/jpeg")}
    )
    assert response.status_code == 400


def test_detect_endpoint_rejects_invalid_image():
    response = client.post(
        "/detect-face",
        files={"file": ("invalid.jpg", b"not-an-image", "image/jpeg")}
    )
    assert response.status_code == 400


def test_detect_endpoint_rejects_oversized_image():
    oversized_content = b"x" * (5 * 1024 * 1024 + 1)

    response = client.post(
        "/detect-face",
        files={"file": ("large.jpg", oversized_content, "image/jpeg")}
    )
    assert response.status_code == 413


def test_embedding_endpoint_is_not_public():
    response = client.post(
        "/extract-face",
        files={"file": ("test.jpg", b"invalid", "image/jpeg")}
    )
    assert response.status_code == 404

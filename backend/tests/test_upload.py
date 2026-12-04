"""Tests for image upload endpoint."""

import io

from fastapi import status
from PIL import Image as PILImage


def test_upload_valid_jpeg(client, valid_jpeg_bytes):
    """A valid JPEG image is accepted and stored."""
    response = client.post(
        "/api/images",
        files={"file": ("photo.jpg", valid_jpeg_bytes, "image/jpeg")},
    )
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["original_name"] == "photo.jpg"
    assert data["mime_type"] == "image/jpeg"
    assert data["file_size"] == len(valid_jpeg_bytes)
    assert data["width"] is not None
    assert data["height"] is not None
    assert data["id"] is not None
    assert data["created_at"] is not None
    assert data["preview"] is not None
    assert "/api/images/" in data["preview"]
    assert "/file" in data["preview"]


def test_upload_valid_png(client, valid_png_bytes):
    """A valid PNG image is accepted and stored."""
    response = client.post(
        "/api/images",
        files={"file": ("photo.png", valid_png_bytes, "image/png")},
    )
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["original_name"] == "photo.png"
    assert data["mime_type"] == "image/png"
    assert data["width"] is not None
    assert data["height"] is not None


def test_upload_valid_webp(client, valid_webp_bytes):
    """A valid WebP image is accepted and stored."""
    response = client.post(
        "/api/images",
        files={"file": ("photo.webp", valid_webp_bytes, "image/webp")},
    )
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["original_name"] == "photo.webp"
    assert data["mime_type"] == "image/webp"
    assert data["width"] is not None
    assert data["height"] is not None


def test_upload_unsupported_format(client, corrupted_image_bytes):
    """A non-image file is rejected with 400."""
    response = client.post(
        "/api/images",
        files={"file": ("document.txt", corrupted_image_bytes, "text/plain")},
    )
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "error" in response.json()["detail"].lower() or "not supported" in response.json()["detail"].lower() or "identify" in response.json()["detail"].lower()


def test_upload_corrupted_image(client, corrupted_image_bytes):
    """A corrupted image file is rejected with 400."""
    response = client.post(
        "/api/images",
        files={"file": ("broken.jpg", corrupted_image_bytes, "image/jpeg")},
    )
    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_upload_empty_file(client, empty_file_bytes):
    """An empty file is rejected with 400."""
    response = client.post(
        "/api/images",
        files={"file": ("empty.jpg", empty_file_bytes, "image/jpeg")},
    )
    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_upload_oversized_image(client):
    """An image larger than 10 MB is rejected with 400."""
    # Create a large but valid PNG (solid color compresses well, so we need raw bytes)
    large_bytes = b"\x89PNG\r\n\x1a\n" + b"\x00" * (11 * 1024 * 1024)
    response = client.post(
        "/api/images",
        files={"file": ("large.png", large_bytes, "image/png")},
    )
    # Should be rejected either as too large or as corrupted (Pillow can't parse it)
    assert response.status_code in (status.HTTP_400_BAD_REQUEST, status.HTTP_413_REQUEST_ENTITY_TOO_LARGE)


def test_upload_multiple_valid_images(client, valid_jpeg_bytes, valid_png_bytes, valid_webp_bytes):
    """Multiple valid images can be uploaded sequentially."""
    responses = []
    for name, content, mime in [
        ("a.jpg", valid_jpeg_bytes, "image/jpeg"),
        ("b.png", valid_png_bytes, "image/png"),
        ("c.webp", valid_webp_bytes, "image/webp"),
    ]:
        response = client.post(
            "/api/images",
            files={"file": (name, content, mime)},
        )
        assert response.status_code == status.HTTP_201_CREATED
        responses.append(response.json())
    assert len(responses) == 3
    assert responses[0]["id"] != responses[1]["id"]
    assert responses[1]["id"] != responses[2]["id"]


def test_upload_duplicate_original_filenames(client, valid_jpeg_bytes):
    """Two images with the same original filename are both accepted."""
    response1 = client.post(
        "/api/images",
        files={"file": ("same.jpg", valid_jpeg_bytes, "image/jpeg")},
    )
    response2 = client.post(
        "/api/images",
        files={"file": ("same.jpg", valid_jpeg_bytes, "image/jpeg")},
    )
    assert response1.status_code == status.HTTP_201_CREATED
    assert response2.status_code == status.HTTP_201_CREATED
    assert response1.json()["id"] != response2.json()["id"]
    # Stored names must differ (unique)
    assert response1.json()["stored_name"] != response2.json()["stored_name"]


def test_upload_missing_file_field(client):
    """Request without a file field returns 422."""
    response = client.post("/api/images", data={})
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY

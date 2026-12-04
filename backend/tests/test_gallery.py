"""Tests for the gallery listing endpoint."""

from fastapi import status


def test_gallery_empty(client):
    """An empty gallery returns an empty list."""
    response = client.get("/api/images")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["images"] == []
    assert data["total"] == 0


def test_gallery_returns_uploaded_images(client, valid_jpeg_bytes, valid_png_bytes):
    """Uploaded images appear in the gallery with correct metadata."""
    # Upload two images
    r1 = client.post(
        "/api/images",
        files={"file": ("first.jpg", valid_jpeg_bytes, "image/jpeg")},
    )
    r2 = client.post(
        "/api/images",
        files={"file": ("second.png", valid_png_bytes, "image/png")},
    )
    assert r1.status_code == status.HTTP_201_CREATED
    assert r2.status_code == status.HTTP_201_CREATED

    response = client.get("/api/images")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["total"] == 2
    assert len(data["images"]) == 2

    # Check metadata fields
    for img in data["images"]:
        assert "id" in img
        assert "original_name" in img
        assert "mime_type" in img
        assert "file_size" in img
        assert "width" in img
        assert "height" in img
        assert "created_at" in img
        assert "preview" in img
        assert img["preview"].startswith("http")


def test_gallery_sort_newest_first(client, valid_jpeg_bytes, valid_png_bytes):
    """Gallery defaults to newest first."""
    r1 = client.post(
        "/api/images",
        files={"file": ("first.jpg", valid_jpeg_bytes, "image/jpeg")},
    )
    r2 = client.post(
        "/api/images",
        files={"file": ("second.png", valid_png_bytes, "image/png")},
    )
    assert r1.status_code == status.HTTP_201_CREATED
    assert r2.status_code == status.HTTP_201_CREATED

    response = client.get("/api/images?sort=newest")
    data = response.json()
    # Second upload should be first (newest)
    assert data["images"][0]["original_name"] == "second.png"
    assert data["images"][1]["original_name"] == "first.jpg"


def test_gallery_sort_oldest_first(client, valid_jpeg_bytes, valid_png_bytes):
    """Gallery can be sorted oldest first."""
    client.post(
        "/api/images",
        files={"file": ("first.jpg", valid_jpeg_bytes, "image/jpeg")},
    )
    client.post(
        "/api/images",
        files={"file": ("second.png", valid_png_bytes, "image/png")},
    )

    response = client.get("/api/images?sort=oldest")
    data = response.json()
    # First upload should be first (oldest)
    assert data["images"][0]["original_name"] == "first.jpg"
    assert data["images"][1]["original_name"] == "second.png"


def test_gallery_invalid_sort_parameter(client):
    """An invalid sort parameter returns 422."""
    response = client.get("/api/images?sort=invalid")
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_gallery_preview_url_works(client, valid_jpeg_bytes):
    """The preview URL in gallery response points to the file endpoint."""
    r = client.post(
        "/api/images",
        files={"file": ("preview_test.jpg", valid_jpeg_bytes, "image/jpeg")},
    )
    assert r.status_code == status.HTTP_201_CREATED
    image_id = r.json()["id"]

    response = client.get("/api/images")
    data = response.json()
    preview_url = data["images"][0]["preview"]
    assert f"/api/images/{image_id}/file" in preview_url

    # The preview URL should actually serve the image
    file_response = client.get(preview_url)
    assert file_response.status_code == status.HTTP_200_OK
    assert file_response.headers["content-type"] == "image/jpeg"

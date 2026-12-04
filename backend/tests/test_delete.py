"""Tests for image deletion endpoint."""

from fastapi import status


def test_delete_success(client, valid_jpeg_bytes):
    """An uploaded image can be deleted: file and record removed."""
    r = client.post(
        "/api/images",
        files={"file": ("todelete.jpg", valid_jpeg_bytes, "image/jpeg")},
    )
    assert r.status_code == status.HTTP_201_CREATED
    image_id = r.json()["id"]

    # Verify it exists
    get_resp = client.get(f"/api/images/{image_id}")
    assert get_resp.status_code == status.HTTP_200_OK

    # Delete it
    del_resp = client.delete(f"/api/images/{image_id}")
    assert del_resp.status_code == status.HTTP_200_OK
    assert del_resp.json()["id"] == image_id
    assert del_resp.json()["deleted"] is True

    # Verify metadata is gone
    get_resp2 = client.get(f"/api/images/{image_id}")
    assert get_resp2.status_code == status.HTTP_404_NOT_FOUND

    # Verify file is gone
    file_resp = client.get(f"/api/images/{image_id}/file")
    assert file_resp.status_code == status.HTTP_404_NOT_FOUND


def test_delete_missing_id(client):
    """Deleting a non-existent image returns 404."""
    response = client.delete("/api/images/999999")
    assert response.status_code == status.HTTP_404_NOT_FOUND


def test_delete_removes_from_gallery(client, valid_jpeg_bytes, valid_png_bytes):
    """Deleted image no longer appears in the gallery."""
    r1 = client.post(
        "/api/images",
        files={"file": ("keep.jpg", valid_jpeg_bytes, "image/jpeg")},
    )
    r2 = client.post(
        "/api/images",
        files={"file": ("remove.png", valid_png_bytes, "image/png")},
    )
    assert r1.status_code == status.HTTP_201_CREATED
    assert r2.status_code == status.HTTP_201_CREATED
    remove_id = r2.json()["id"]

    client.delete(f"/api/images/{remove_id}")

    response = client.get("/api/images")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["total"] == 1
    assert data["images"][0]["id"] == r1.json()["id"]


def test_delete_twice_returns_404(client, valid_jpeg_bytes):
    """Deleting the same image twice returns 404 the second time."""
    r = client.post(
        "/api/images",
        files={"file": ("once.jpg", valid_jpeg_bytes, "image/jpeg")},
    )
    assert r.status_code == status.HTTP_201_CREATED
    image_id = r.json()["id"]

    # First delete succeeds
    assert client.delete(f"/api/images/{image_id}").status_code == status.HTTP_200_OK
    # Second delete fails
    assert client.delete(f"/api/images/{image_id}").status_code == status.HTTP_404_NOT_FOUND

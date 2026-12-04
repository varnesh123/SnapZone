"""Image service: file storage, Pillow validation, and image processing."""

import os
import shutil
from typing import List, Optional, Tuple
from uuid import uuid4

from PIL import Image as PILImage, UnidentifiedImageError

from app.config import settings
from app.database import SessionLocal
from app.models import Image


class ImageServiceError(Exception):
    """Raised when image processing fails."""


class ImageTooLarge(ImageServiceError):
    """Raised when an image exceeds the maximum allowed file size."""


class UnsupportedFormat(ImageServiceError):
    """Raised when an image format is not JPEG, PNG, or WebP."""


class CorruptedImage(ImageServiceError):
    """Raised when an image file is corrupted or not a valid image."""


class EmptyFile(ImageServiceError):
    """Raised when an uploaded file is empty."""


class ImageDimensionsExceeded(ImageServiceError):
    """Raised when image width or height exceeds the maximum dimension."""


def validate_image_file(file_content: bytes, filename: str) -> Tuple[str, int, int, int]:
    """Validate an uploaded image using Pillow content inspection.

    Never trusts client-provided MIME types, extensions, or filenames.
    Returns (mime_type, file_size, width, height).
    """

    if not file_content:
        raise EmptyFile("Uploaded file is empty.")

    if len(file_content) > settings.max_file_size:
        raise ImageTooLarge(
            f"File exceeds {settings.max_file_size // (1024 * 1024)} MB limit."
        )

    try:
        img = PILImage.open(__import__("io").BytesIO(file_content))
        img.verify()  # Check for corruption without decoding full image
    except UnidentifiedImageError:
        raise CorruptedImage("Unable to identify image file. It may be corrupted.")
    except Exception as exc:  # noqa: BLE001
        raise CorruptedImage(f"Invalid image data: {exc}")

    # Re-open after verify() — verify() leaves the file in an unusable state
    img = PILImage.open(__import__("io").BytesIO(file_content))

    fmt = img.format
    if fmt is None:
        raise CorruptedImage("Image format could not be determined.")

    mime_type = _pil_format_to_mime(fmt)
    if mime_type not in settings.allowed_mime_types:
        raise UnsupportedFormat(
            f"Format '{fmt}' is not supported. "
            f"Allowed: JPEG, PNG, WebP."
        )

    width, height = img.size
    if width > settings.max_image_dimension or height > settings.max_image_dimension:
        raise ImageDimensionsExceeded(
            f"Image dimensions ({width}x{height}) exceed maximum "
            f"({settings.max_image_dimension}x{settings.max_image_dimension})."
        )

    return mime_type, len(file_content), width, height


def _pil_format_to_mime(fmt: str) -> str:
    """Map Pillow format string to MIME type."""
    mapping = {
        "JPEG": "image/jpeg",
        "PNG": "image/png",
        "WEBP": "image/webp",
    }
    return mapping.get(fmt.upper(), f"image/{fmt.lower()}")


def generate_unique_filename(original_name: str) -> str:
    """Generate a unique, safe stored filename using UUID."""
    ext = ""
    if "." in original_name:
        ext = "." + original_name.rsplit(".", 1)[-1].lower()
    # Sanitize extension to prevent path traversal or double extensions
    safe_ext = "".join(c for c in ext if c.isalnum() or c == ".")
    return f"{uuid4().hex}{safe_ext}"


def save_image_file(file_content: bytes, stored_name: str) -> str:
    """Save image bytes to the storage directory. Returns the full path."""
    storage_dir = settings.storage_dir
    os.makedirs(storage_dir, exist_ok=True)
    file_path = os.path.join(storage_dir, stored_name)
    with open(file_path, "wb") as f:
        f.write(file_content)
    return file_path


def delete_image_file(stored_name: str) -> bool:
    """Delete the physical image file. Returns True if deleted, False if missing."""
    file_path = os.path.join(settings.storage_dir, stored_name)
    if os.path.exists(file_path):
        os.remove(file_path)
        return True
    return False


def image_file_path(stored_name: str) -> str:
    """Return the full filesystem path for a stored image."""
    return os.path.join(settings.storage_dir, stored_name)


def image_file_exists(stored_name: str) -> bool:
    """Check whether the physical image file exists."""
    return os.path.exists(image_file_path(stored_name))


def create_image_record(
    db: SessionLocal,
    original_name: str,
    mime_type: str,
    file_size: int,
    width: Optional[int],
    height: Optional[int],
    stored_name: str,
) -> Image:
    """Persist image metadata in SQLite."""
    db_image = Image(
        original_name=original_name,
        stored_name=stored_name,
        mime_type=mime_type,
        file_size=file_size,
        width=width,
        height=height,
    )
    db.add(db_image)
    db.commit()
    db.refresh(db_image)
    return db_image


def get_image_by_id(db: SessionLocal, image_id: int) -> Optional[Image]:
    """Fetch an image record by its primary key."""
    return db.query(Image).filter(Image.id == image_id).first()


def list_images(db: SessionLocal, sort: str = "newest") -> List[Image]:
    """List all images ordered by creation date."""
    query = db.query(Image)
    if sort == "oldest":
        query = query.order_by(Image.created_at.asc())
    else:
        query = query.order_by(Image.created_at.desc())
    return query.all()


def delete_image_record(db: SessionLocal, image_id: int) -> Optional[Image]:
    """Delete an image record from SQLite. Returns the deleted record or None."""
    db_image = get_image_by_id(db, image_id)
    if db_image is None:
        return None
    db.delete(db_image)
    db.commit()
    return db_image

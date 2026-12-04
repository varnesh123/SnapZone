"""Image routes: upload, gallery list, details, file serving, delete."""

from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import ImageDeleteResponse, ImageListResponse, ImageResponse
from app.services import image_service

router = APIRouter()


def _build_preview_url(request: Request, image_id: int) -> str:
    """Build an absolute preview URL for an image.

    Uses the request's base URL so the preview works regardless of
    whether the frontend and backend are on the same origin.
    """
    base = str(request.base_url).rstrip("/")
    return f"{base}/api/images/{image_id}/file"


def _image_to_response(image, request: Request) -> ImageResponse:
    """Convert an SQLAlchemy Image model to a Pydantic response schema."""
    return ImageResponse(
        id=image.id,
        original_name=image.original_name,
        stored_name=image.stored_name,
        mime_type=image.mime_type,
        file_size=image.file_size,
        width=image.width,
        height=image.height,
        created_at=image.created_at,
        preview=_build_preview_url(request, image.id),
    )


@router.post(
    "/images",
    response_model=ImageResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a single image",
    description="Upload one image file (JPEG, PNG, WebP). Max 10 MB per file.",
)
async def upload_image(
    request: Request,
    file: UploadFile = File(..., description="Image file to upload"),
    db: Session = Depends(get_db),
) -> ImageResponse:
    """Upload and validate a single image.

    The file is verified with Pillow (content inspection, not client
    MIME type), stored on disk, and metadata saved to SQLite.
    """
    # Read the uploaded file into memory
    file_content = await file.read()

    # Validate using Pillow content inspection
    try:
        mime_type, file_size, width, height = image_service.validate_image_file(
            file_content, file.filename or "unknown"
        )
    except image_service.ImageServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )

    # Generate unique stored filename and save to disk
    stored_name = image_service.generate_unique_filename(file.filename or "image")
    try:
        image_service.save_image_file(file_content, stored_name)
    except OSError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to store image file: {exc}",
        )

    # Persist metadata in SQLite
    try:
        db_image = image_service.create_image_record(
            db=db,
            original_name=file.filename or "unknown",
            mime_type=mime_type,
            file_size=file_size,
            width=width,
            height=height,
            stored_name=stored_name,
        )
    except Exception:
        # Rollback: remove the file if DB write failed
        image_service.delete_image_file(stored_name)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save image metadata.",
        )

    return _image_to_response(db_image, request)


@router.get(
    "/images",
    response_model=ImageListResponse,
    summary="List all images",
    description="Retrieve all uploaded images with metadata. Supports sorting.",
)
def list_images(
    request: Request,
    sort: Optional[str] = Query(
        "newest",
        description="Sort order: 'newest' (default) or 'oldest'",
        regex="^(newest|oldest)$",
    ),
    db: Session = Depends(get_db),
) -> ImageListResponse:
    """Return the gallery list with metadata for each image."""
    images = image_service.list_images(db, sort=sort)
    image_responses = [
        ImageResponse(
            id=img.id,
            original_name=img.original_name,
            stored_name=img.stored_name,
            mime_type=img.mime_type,
            file_size=img.file_size,
            width=img.width,
            height=img.height,
            created_at=img.created_at,
            preview=_build_preview_url(request, img.id),
        )
        for img in images
    ]
    return ImageListResponse(images=image_responses, total=len(image_responses))


@router.get(
    "/images/{image_id}",
    response_model=ImageResponse,
    summary="Get image metadata",
    description="Return metadata for a single image by ID.",
)
def get_image(
    image_id: int,
    request: Request,
    db: Session = Depends(get_db),
) -> ImageResponse:
    """Return metadata for a single image."""
    db_image = image_service.get_image_by_id(db, image_id)
    if db_image is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found.",
        )
    return _image_to_response(db_image, request)


@router.get(
    "/images/{image_id}/file",
    summary="Serve image file",
    description="Return the actual image file with the correct media type.",
)
def get_image_file(image_id: int, db: Session = Depends(get_db)):
    """Serve the actual image file from storage."""
    db_image = image_service.get_image_by_id(db, image_id)
    if db_image is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found.",
        )

    if not image_service.image_file_exists(db_image.stored_name):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image file not found on server.",
        )

    file_path = image_service.image_file_path(db_image.stored_name)

    def iter_file():
        with open(file_path, "rb") as f:
            while True:
                chunk = f.read(8192)
                if not chunk:
                    break
                yield chunk

    return StreamingResponse(
        iter_file(),
        media_type=db_image.mime_type,
        headers={
            "Content-Disposition": f'inline; filename="{db_image.original_name}"'
        },
    )


@router.delete(
    "/images/{image_id}",
    response_model=ImageDeleteResponse,
    summary="Delete an image",
    description="Delete an image file and its metadata record.",
)
def delete_image(
    image_id: int,
    db: Session = Depends(get_db),
) -> ImageDeleteResponse:
    """Delete an image: remove physical file and database record."""
    # Verify the image exists
    db_image = image_service.get_image_by_id(db, image_id)
    if db_image is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found.",
        )

    stored_name = db_image.stored_name

    # Delete physical file (best effort — file may already be missing)
    image_service.delete_image_file(stored_name)

    # Delete database record
    deleted_record = image_service.delete_image_record(db, image_id)
    if deleted_record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found.",
        )

    return ImageDeleteResponse(id=image_id, deleted=True)

"""Pydantic schemas for request and response validation."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict


class ImageBase(BaseModel):
    original_name: str
    mime_type: str
    file_size: int
    width: Optional[int] = None
    height: Optional[int] = None


class ImageCreate(ImageBase):
    """Schema used when creating a new image record."""


class ImageResponse(ImageBase):
    """Schema returned to the client for every image object.

    The `preview` field is a URL the frontend can use directly in an
    `` element (it points at GET /api/images/{id}/file).
    """

    model_config = ConfigDict(from_attributes=True)

    id: int
    stored_name: str
    created_at: datetime
    preview: str


class ImageListResponse(BaseModel):
    """Wrapper for the gallery list endpoint."""

    images: List[ImageResponse]
    total: int


class ImageDeleteResponse(BaseModel):
    """Response returned by DELETE /api/images/{id}."""

    id: int
    deleted: bool


class HealthResponse(BaseModel):
    """Response returned by GET /api/health."""

    status: str
    service: str
    database: str
    storage: str

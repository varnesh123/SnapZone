"""SQLAlchemy database models for the SnapZone backend."""

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Image(Base):
    """Metadata for an uploaded image.

    Actual image bytes are stored on the filesystem; this table holds
    only metadata plus a server-generated stored filename.
    """

    __tablename__ = "images"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    original_name: Mapped[str] = mapped_column(String, nullable=False)
    stored_name: Mapped[str] = mapped_column(
        String, unique=True, nullable=False, index=True
    )
    mime_type: Mapped[str] = mapped_column(String, nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    width: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    height: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )

    def generate_stored_name(self) -> str:
        """Generate a unique, safe stored filename."""
        ext = ""
        if "." in self.original_name:
            ext = "." + self.original_name.rsplit(".", 1)[-1].lower()
        return f"{uuid.uuid4().hex}{ext}"

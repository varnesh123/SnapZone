"""Pytest configuration and shared fixtures for SnapZone backend tests."""

import os
import shutil
import tempfile
from typing import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.database import Base
from app.main import app
from app.config import settings


@pytest.fixture(scope="function")
def temp_storage_dir() -> Generator[str, None, None]:
    """Create a temporary storage directory for test uploads."""
    tmp = tempfile.mkdtemp(prefix="snapzone_test_storage_")
    yield tmp
    shutil.rmtree(tmp, ignore_errors=True)


@pytest.fixture(scope="function")
def temp_db_path() -> Generator[str, None, None]:
    """Create a temporary SQLite database path for tests."""
    tmp_fd, tmp_path = tempfile.mkstemp(prefix="snapzone_test_db_", suffix=".db")
    os.close(tmp_fd)
    os.unlink(tmp_path)  # remove so SQLAlchemy can create it
    yield tmp_path
    if os.path.exists(tmp_path):
        os.unlink(tmp_path)


@pytest.fixture(scope="function")
def db_session(temp_db_path: str, temp_storage_dir: str) -> Generator[Session, None, None]:
    """Create an isolated database session and storage dir for each test."""
    # Override settings for the test
    original_database_url = settings.database_url
    original_storage_dir = settings.storage_dir

    test_database_url = f"sqlite:///{temp_db_path}"
    settings.database_url = test_database_url
    settings.storage_dir = temp_storage_dir

    # Re-create engine and tables for the test database
    engine = create_engine(
        test_database_url,
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(bind=engine)

    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=engine
    )
    session = TestingSessionLocal()

    # Override the get_db dependency
    def override_get_db():
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[__import__("app.database", fromlist=["get_db"]).get_db] = override_get_db

    yield session

    # Cleanup
    session.close()
    app.dependency_overrides.clear()
    settings.database_url = original_database_url
    settings.storage_dir = original_storage_dir


@pytest.fixture(scope="function")
def client(db_session: Session) -> Generator[TestClient, None, None]:
    """Create a TestClient using the test database session."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def valid_jpeg_bytes() -> bytes:
    """Return a minimal valid JPEG image as bytes."""
    from PIL import Image as PILImage
    import io

    img = PILImage.new("RGB", (100, 100), color="red")
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


@pytest.fixture
def valid_png_bytes() -> bytes:
    """Return a minimal valid PNG image as bytes."""
    from PIL import Image as PILImage
    import io

    img = PILImage.new("RGB", (50, 50), color="blue")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture
def valid_webp_bytes() -> bytes:
    """Return a minimal valid WebP image as bytes."""
    from PIL import Image as PILImage
    import io

    img = PILImage.new("RGB", (30, 30), color="green")
    buf = io.BytesIO()
    img.save(buf, format="WEBP")
    return buf.getvalue()


@pytest.fixture
def corrupted_image_bytes() -> bytes:
    """Return bytes that are not a valid image."""
    return b"this is not an image file at all"


@pytest.fixture
def empty_file_bytes() -> bytes:
    """Return empty bytes."""
    return b""

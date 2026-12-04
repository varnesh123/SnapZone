"""Application configuration using environment variables with safe defaults."""

from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    """Runtime configuration. Values can be overridden via environment
    variables or a `.env` file in the backend directory."""

    # Application
    app_name: str = "SnapZone"
    debug: bool = True
    api_v1_str: str = "/api"

    # Server
    host: str = "127.0.0.1"
    port: int = 8000

    # CORS - origins allowed to call the API (frontend dev server)
    backend_cors_origins: List[str] = ["http://localhost:8766"]

    # Database (SQLite)
    database_url: str = "sqlite:///./snapzone.db"

    # File storage
    storage_dir: str = "./storage/uploads"
    max_file_size: int = 10 * 1024 * 1024  # 10 MB
    max_image_dimension: int = 10000  # max width or height in pixels

    # Allowed image MIME types (verified by Pillow content inspection)
    allowed_mime_types: List[str] = ["image/jpeg", "image/png", "image/webp"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False


settings = Settings()

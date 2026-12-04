"""SnapZone FastAPI application entry point."""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.config import settings
from app.database import SessionLocal, create_tables, engine
from app.routes import images

app = FastAPI(
    title=settings.app_name,
    description="Editorial Darkroom photography gallery backend.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ---------------------------------------------------------------------------
# CORS — permit the frontend development origin
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.backend_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(images.router, prefix=settings.api_v1_str if hasattr(settings, "api_v1_str") else "/api")

# ---------------------------------------------------------------------------
# Startup: create database tables
# ---------------------------------------------------------------------------
@app.on_event("startup")
def on_startup() -> None:
    """Create database tables and ensure storage directory exists."""
    create_tables()
    os.makedirs(settings.storage_dir, exist_ok=True)


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
@app.get(
    "/api/health",
    response_model=dict,
    summary="Health check",
    description="Returns API status and database connectivity.",
)
def health():
    """Return health status including database connectivity."""
    db_status = "ok"
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
    except Exception as exc:  # noqa: BLE001
        db_status = f"error: {exc}"

    storage_status = "ok"
    try:
        os.makedirs(settings.storage_dir, exist_ok=True)
        # Test write
        test_path = os.path.join(settings.storage_dir, ".write_test")
        with open(test_path, "w") as f:
            f.write("ok")
        os.remove(test_path)
    except Exception as exc:  # noqa: BLE001
        storage_status = f"error: {exc}"

    overall = "ok" if db_status == "ok" and storage_status == "ok" else "degraded"

    return {
        "status": overall,
        "service": settings.app_name,
        "database": db_status,
        "storage": storage_status,
    }

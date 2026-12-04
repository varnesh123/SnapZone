"""Tests for the health check endpoint."""

from app.schemas import HealthResponse


def test_health_returns_ok(client):
    """API responds successfully with status ok."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "SnapZone"
    assert data["database"] == "ok"
    assert data["storage"] == "ok"


def test_health_response_schema(client):
    """Health response matches the expected schema."""
    response = client.get("/api/health")
    health = HealthResponse(**response.json())
    assert health.status in ("ok", "degraded")
    assert health.database == "ok"

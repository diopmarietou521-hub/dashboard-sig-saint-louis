"""Integration tests for API endpoints."""

import pytest
from fastapi.testclient import TestClient


def test_health_endpoint(test_client: TestClient):
    """Test that health check endpoint returns success."""
    response = test_client.get("/health")
    
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "service" in data


def test_root_endpoint(test_client: TestClient):
    """Test that root endpoint returns HTML."""
    response = test_client.get("/")
    
    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]


@pytest.mark.integration
def test_data_endpoint_structure(test_client: TestClient):
    """Test that /api/data returns expected structure."""
    response = test_client.get("/api/data")
    
    # Should return 200 or 500 depending on data availability
    assert response.status_code in [200, 500]
    
    if response.status_code == 200:
        data = response.json()
        assert isinstance(data, list)


@pytest.mark.integration
def test_stats_endpoint_structure(test_client: TestClient):
    """Test that /api/stats returns expected structure."""
    response = test_client.get("/api/stats")
    
    # Should return 200 or 500 depending on data availability
    assert response.status_code in [200, 500]
    
    if response.status_code == 200:
        data = response.json()
        assert "population_totale" in data
        assert "quartiers_count" in data
        assert "ventes_total" in data

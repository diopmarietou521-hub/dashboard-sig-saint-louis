"""Test configuration and fixtures."""

import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def test_client():
    """Create a test client for the FastAPI application."""
    from app.main import app
    return TestClient(app)


@pytest.fixture
def sample_quartier_data():
    """Provide sample quartier data for tests."""
    return {
        "quartier": "Sor",
        "latitude": 16.034,
        "longitude": -16.245,
        "population": 45000,
        "urbain_rural": "URBAIN",
        "cartes_vendues": 450,
        "montant": 2250000,
        "visite": True,
        "progression": 75
    }

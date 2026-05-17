"""Unit tests for models.data module."""

import pytest
from pydantic import ValidationError
from app.models.data import QuartierData, TypeLocalite, VenteCreate, VisiteCreate


class TestQuartierData:
    """Test QuartierData model validation."""
    
    def test_valid_quartier_data(self):
        """Test creating valid QuartierData."""
        data = QuartierData(
            quartier="Sor",
            latitude=16.034,
            longitude=-16.245,
            population=45000,
            urbain_rural="URBAIN",
            cartes_vendues=450,
            montant=2250000,
            visite=True,
            progression=75
        )
        
        assert data.quartier == "Sor"
        assert data.population == 45000
    
    def test_invalid_quartier_name_empty(self):
        """Test that empty quartier name is rejected."""
        with pytest.raises(ValidationError):
            QuartierData(
                quartier="",
                latitude=16.034,
                longitude=-16.245,
                population=45000
            )
    
    def test_invalid_latitude_range(self):
        """Test that invalid latitude is rejected."""
        with pytest.raises(ValidationError):
            QuartierData(
                quartier="Sor",
                latitude=125.0,  # Invalid: > 90
                longitude=-16.245,
                population=45000
            )
    
    def test_invalid_longitude_range(self):
        """Test that invalid longitude is rejected."""
        with pytest.raises(ValidationError):
            QuartierData(
                quartier="Sor",
                latitude=16.034,
                longitude=225.0,  # Invalid: > 180
                population=45000
            )
    
    def test_negative_population_rejected(self):
        """Test that negative population is rejected."""
        with pytest.raises(ValidationError):
            QuartierData(
                quartier="Sor",
                latitude=16.034,
                longitude=-16.245,
                population=-1000  # Invalid
            )
    
    def test_default_values(self):
        """Test default values for optional fields."""
        data = QuartierData(
            quartier="Sor",
            latitude=16.034,
            longitude=-16.245,
            population=45000
        )
        
        assert data.urbain_rural == TypeLocalite.URBAIN
        assert data.cartes_vendues == 0
        assert data.montant == 0
        assert data.visite is False
        assert data.progression == 0


class TestTypeLocalite:
    """Test TypeLocalite enum."""
    
    def test_urbain_value(self):
        """Test URBAIN enum value."""
        assert TypeLocalite.URBAIN == "URBAIN"
    
    def test_rural_value(self):
        """Test RURAL enum value."""
        assert TypeLocalite.RURAL == "RURAL"


class TestVenteCreate:
    """Test VenteCreate model validation."""
    
    def test_valid_vente(self):
        """Test creating valid VenteCreate."""
        data = VenteCreate(
            quartier="Sor",
            cartes=100,
            montant=500000
        )
        
        assert data.quartier == "Sor"
        assert data.cartes == 100
    
    def test_invalid_cartes_zero(self):
        """Test that zero cartes is rejected."""
        with pytest.raises(ValidationError):
            VenteCreate(
                quartier="Sor",
                cartes=0,  # Invalid: must be > 0
                montant=500000
            )


class TestVisiteCreate:
    """Test VisiteCreate model validation."""
    
    def test_valid_visite(self):
        """Test creating valid VisiteCreate."""
        data = VisiteCreate(
            quartier="Sor",
            date="2024-05-16",
            statut="realisee"
        )
        
        assert data.quartier == "Sor"
        assert data.date == "2024-05-16"
    
    def test_invalid_date_format(self):
        """Test that invalid date format is rejected."""
        with pytest.raises(ValidationError):
            VisiteCreate(
                quartier="Sor",
                date="16/05/2024",  # Invalid format
                statut="realisee"
            )
    
    def test_invalid_statut(self):
        """Test that invalid statut is rejected."""
        with pytest.raises(ValidationError):
            VisiteCreate(
                quartier="Sor",
                date="2024-05-16",
                statut="invalide"  # Invalid status
            )

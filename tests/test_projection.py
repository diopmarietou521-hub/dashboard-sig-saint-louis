"""Unit tests for utils.projection module."""

import pytest
from app.utils.projection import project_coordinates, get_transformer


class TestCoordinateProjection:
    """Test coordinate projection utilities."""
    
    def test_get_transformer(self):
        """Test that transformer is created and cached."""
        transformer1 = get_transformer()
        transformer2 = get_transformer()
        
        # Should return the same cached instance
        assert transformer1 is transformer2
    
    def test_project_coordinates_valid(self):
        """Test projecting valid UTM coordinates to WGS84."""
        # UTM Zone 28N coordinates (Senegal)
        x, y = 488000, 1770000
        
        lat, lng = project_coordinates(x, y)
        
        # Result should be in valid WGS84 range
        assert -90 <= lat <= 90
        assert -180 <= lng <= 180
    
    def test_project_coordinates_with_none_x(self):
        """Test that None x coordinate raises ValueError."""
        with pytest.raises(ValueError, match="Coordinates cannot be None"):
            project_coordinates(None, 1770000)
    
    def test_project_coordinates_with_none_y(self):
        """Test that None y coordinate raises ValueError."""
        with pytest.raises(ValueError, match="Coordinates cannot be None"):
            project_coordinates(488000, None)
    
    def test_project_coordinates_returns_tuple(self):
        """Test that projection returns lat, lng tuple."""
        result = project_coordinates(488000, 1770000)
        
        assert isinstance(result, tuple)
        assert len(result) == 2

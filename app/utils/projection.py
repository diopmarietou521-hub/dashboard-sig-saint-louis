"""Coordinate projection utilities.

This module provides coordinate transformation functions from UTM to WGS84.
"""

import pyproj
from functools import lru_cache
from typing import Tuple

# CRS definitions
UTM_ZONE_28N = "EPSG:32628"  # UTM Zone 28N for Senegal/Saint-Louis
WGS84 = "EPSG:4326"  # World Geodetic System 1984


@lru_cache(maxsize=1)
def get_transformer() -> pyproj.Transformer:
    """Get cached coordinate transformer.
    
    Transforms coordinates from UTM Zone 28N to WGS84.
    Result is cached for performance.
    
    Returns:
        Configured pyproj Transformer instance
    """
    return pyproj.Transformer.from_crs(UTM_ZONE_28N, WGS84, always_xy=True)


def project_coordinates(x: float, y: float) -> Tuple[float, float]:
    """Project UTM coordinates to WGS84 (latitude, longitude).
    
    Args:
        x: UTM X coordinate (easting)
        y: UTM Y coordinate (northing)
        
    Returns:
        Tuple of (latitude, longitude) in WGS84
        
    Raises:
        ValueError: If coordinates are None or invalid
        
    Example:
        >>> lat, lng = project_coordinates(488000, 1700000)
        >>> print(f"Coordinates: {lat}, {lng}")
    """
    if x is None or y is None:
        raise ValueError("Coordinates cannot be None")
    
    transformer = get_transformer()
    lng, lat = transformer.transform(x, y)
    return lat, lng
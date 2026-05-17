"""Data models for SIG Saint-Louis application.

This module defines Pydantic models for request/response validation
and data serialization.
"""

from pydantic import BaseModel, Field, validator
from typing import List, Optional
from enum import Enum


class TypeLocalite(str, Enum):
    """Enumeration for location types."""
    URBAIN = "URBAIN"
    RURAL = "RURAL"

class QuartierData(BaseModel):
    """Represents quarter/neighborhood data.
    
    Attributes:
        quartier: Quarter name
        latitude: Geographic latitude (-90 to 90)
        longitude: Geographic longitude (-180 to 180)
        population: Population count
        urbain_rural: Location type (URBAIN or RURAL)
        cartes_vendues: Number of cards sold
        montant: Total amount in monetary units
        visite: Whether quarter was visited
        progression: Progress percentage (0-100)
    """
    quartier: str = Field(..., min_length=1, max_length=100, description="Quarter name")
    latitude: float = Field(..., ge=-90, le=90, description="Geographic latitude")
    longitude: float = Field(..., ge=-180, le=180, description="Geographic longitude")
    population: int = Field(..., ge=0, description="Population count")
    urbain_rural: TypeLocalite = Field(default=TypeLocalite.URBAIN, description="Location type")
    cartes_vendues: int = Field(default=0, ge=0, description="Number of cards sold")
    montant: int = Field(default=0, ge=0, description="Total amount")
    visite: bool = Field(default=False, description="Visit status")
    progression: int = Field(default=0, ge=0, le=100, description="Progress percentage")

    @validator('latitude', 'longitude')
    def check_coordinates(cls, v: float) -> float:
        """Validate that coordinates are numeric.
        
        Args:
            v: Coordinate value to validate
            
        Returns:
            The validated coordinate value
            
        Raises:
            ValueError: If coordinate is not a number
        """
        if not isinstance(v, (int, float)):
            raise ValueError('Coordinates must be numbers')
        return v

class VenteCreate(BaseModel):
    """Model for creating a new sale record."""
    quartier: str = Field(..., min_length=1, description="Quarter name")
    cartes: int = Field(..., gt=0, description="Number of cards sold")
    montant: int = Field(..., gt=0, description="Sale amount")


class VisiteCreate(BaseModel):
    """Model for creating a new visit record."""
    quartier: str = Field(..., min_length=1, description="Quarter name")
    date: str = Field(..., pattern=r'^\d{4}-\d{2}-\d{2}$', description="Visit date (YYYY-MM-DD)")
    statut: str = Field(..., pattern=r'^(planifiee|realisee|annulee)$', description="Visit status")


class ActiviteCreate(BaseModel):
    """Model for creating a new activity record."""
    type: str = Field(..., min_length=1, description="Activity type")
    quartier: str = Field(..., min_length=1, description="Quarter name")
    participants: int = Field(..., gt=0, description="Number of participants")


class StatsResponse(BaseModel):
    """Model for statistics response.
    
    Attributes:
        ventes_total: Total sales amount
        visites_total: Total number of visits
        activites_total: Total number of activities
        population_totale: Total population covered
        quartiers_count: Number of quarters covered
    """
    ventes_total: int = Field(description="Total sales amount")
    visites_total: int = Field(default=0, description="Total visits")
    activites_total: int = Field(default=0, description="Total activities")
    population_totale: int = Field(description="Total population")
    quartiers_count: int = Field(description="Number of quarters")
    couverture_pct: float = Field(default=0.0, description="Coverage percentage")
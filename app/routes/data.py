"""Data API routes for Saint-Louis SIG.

This module defines API endpoints for accessing quarter data and statistics.
"""

from fastapi import APIRouter, HTTPException
from typing import List
import logging
from ..models.data import QuartierData, StatsResponse
from ..services.data_service import data_service

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/data", response_model=List[QuartierData])
async def get_data() -> List[QuartierData]:
    """Get quarter data for all Saint-Louis neighborhoods.
    
    Retrieves processed data for all quarters including coordinates,
    population, sales metrics, and visit status.
    
    Returns:
        List of QuartierData objects
        
    Raises:
        HTTPException: If data processing fails
    """
    try:
        data = data_service.process_saint_louis_data()
        logger.info(f"Returning {len(data)} data points")
        return data
    except FileNotFoundError as e:
        logger.error(f"Data file not found: {e}")
        raise HTTPException(
            status_code=500, 
            detail="Fichier de données non trouvé"
        )
    except Exception as e:
        logger.error(f"Error fetching data: {e}")
        raise HTTPException(
            status_code=500, 
            detail="Erreur lors de la récupération des données"
        )

@router.get("/stats", response_model=StatsResponse)
async def get_stats() -> StatsResponse:
    """Get general statistics for Saint-Louis.
    
    Calculates and returns aggregated statistics including:
    - Total population
    - Number of quarters
    - Total sales amount
    - Visit count and coverage percentage
    
    Returns:
        StatsResponse with statistics
        
    Raises:
        HTTPException: If statistics calculation fails
    """
    try:
        stats = data_service.get_stats()
        if not stats:
            raise ValueError("No statistics data available")
        return StatsResponse(**stats)
    except ValueError as e:
        logger.error(f"Invalid statistics data: {e}")
        raise HTTPException(
            status_code=500, 
            detail="Données statistiques invalides"
        )
    except Exception as e:
        logger.error(f"Error fetching stats: {e}")
        raise HTTPException(
            status_code=500, 
            detail="Erreur lors du calcul des statistiques"
        )
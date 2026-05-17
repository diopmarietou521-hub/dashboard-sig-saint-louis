"""Visits (Visites) API routes.

This module defines endpoints for managing visit records and tracking
field visits to quarters in Saint-Louis.
"""

from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
import logging
from ..models.data import VisiteCreate

logger = logging.getLogger(__name__)

router = APIRouter()

# In-memory storage for demonstration (replace with database in production)
visites_db: List[Dict[str, Any]] = []

@router.post("/visites")
async def create_visite(visite: VisiteCreate) -> Dict[str, Any]:
    """Create a new visit record.
    
    Records a planned, completed, or cancelled visit to a quarter.
    
    Args:
        visite: VisiteCreate object with quartier, date, and statut
        
    Returns:
        Dictionary with success message and created record ID
        
    Raises:
        HTTPException: If record creation fails
    """
    try:
        visite_dict = visite.dict()
        visite_dict["id"] = len(visites_db) + 1
        visites_db.append(visite_dict)
        logger.info(f"Visit created: {visite_dict}")
        return {
            "message": "Visite enregistrée",
            "id": visite_dict["id"],
            "data": visite_dict
        }
    except Exception as e:
        logger.error(f"Error creating visit: {e}")
        raise HTTPException(
            status_code=500,
            detail="Erreur lors de l'enregistrement de la visite"
        )

@router.get("/visites")
async def get_visites() -> List[Dict[str, Any]]:
    """Get all visit records.
    
    Retrieves the complete list of all recorded visits.
    
    Returns:
        List of dictionaries containing visit information
    """
    logger.info(f"Retrieving {len(visites_db)} visit records")
    return visites_db
"""Activities (Activites) API routes.

This module defines endpoints for managing community activities and events
in Saint-Louis quarters.
"""

from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
import logging
from ..models.data import ActiviteCreate

logger = logging.getLogger(__name__)

router = APIRouter()

# In-memory storage for demonstration (replace with database in production)
activites_db: List[Dict[str, Any]] = []

@router.post("/activites")
async def create_activite(activite: ActiviteCreate) -> Dict[str, Any]:
    """Create a new activity record.
    
    Records a community activity or event in a specific quarter.
    
    Args:
        activite: ActiviteCreate object with type, quartier, and participants
        
    Returns:
        Dictionary with success message and created record ID
        
    Raises:
        HTTPException: If record creation fails
    """
    try:
        activite_dict = activite.dict()
        activite_dict["id"] = len(activites_db) + 1
        activites_db.append(activite_dict)
        logger.info(f"Activity created: {activite_dict}")
        return {
            "message": "Activité enregistrée",
            "id": activite_dict["id"],
            "data": activite_dict
        }
    except Exception as e:
        logger.error(f"Error creating activity: {e}")
        raise HTTPException(
            status_code=500,
            detail="Erreur lors de l'enregistrement de l'activité"
        )

@router.get("/activites")
async def get_activites() -> List[Dict[str, Any]]:
    """Get all activity records.
    
    Retrieves the complete list of all recorded activities.
    
    Returns:
        List of dictionaries containing activity information
    """
    logger.info(f"Retrieving {len(activites_db)} activity records")
    return activites_db
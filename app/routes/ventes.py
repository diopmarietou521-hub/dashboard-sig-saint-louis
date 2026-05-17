"""Sales (Ventes) API routes.

This module defines endpoints for managing sales records of cards sold
in Saint-Louis quarters.
"""

from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
import logging
from ..models.data import VenteCreate

logger = logging.getLogger(__name__)

router = APIRouter()

# In-memory storage for demonstration (replace with database in production)
ventes_db: List[Dict[str, Any]] = []

@router.post("/ventes")
async def create_vente(vente: VenteCreate) -> Dict[str, Any]:
    """Create a new sales record.
    
    Records the sale of cards in a specific quarter.
    
    Args:
        vente: VenteCreate object with quartier, cartes, and montant
        
    Returns:
        Dictionary with success message and created record ID
        
    Raises:
        HTTPException: If record creation fails
    """
    try:
        vente_dict = vente.dict()
        vente_dict["id"] = len(ventes_db) + 1
        ventes_db.append(vente_dict)
        logger.info(f"Sale created: {vente_dict}")
        return {
            "message": "Vente enregistrée",
            "id": vente_dict["id"],
            "data": vente_dict
        }
    except Exception as e:
        logger.error(f"Error creating sale: {e}")
        raise HTTPException(
            status_code=500,
            detail="Erreur lors de l'enregistrement de la vente"
        )

@router.get("/ventes")
async def get_ventes() -> List[Dict[str, Any]]:
    """Get all sales records.
    
    Retrieves the complete list of all recorded card sales.
    
    Returns:
        List of dictionaries containing sales information
    """
    logger.info(f"Retrieving {len(ventes_db)} sales records")
    return ventes_db
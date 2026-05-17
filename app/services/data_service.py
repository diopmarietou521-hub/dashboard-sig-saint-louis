"""Business logic for Saint-Louis data processing.

This module contains the main data service that loads, processes, and
maintains statistics for Saint-Louis quarters.
"""

import pandas as pd
import logging
from functools import lru_cache
from typing import List, Dict, Any, Optional
from ..models.data import QuartierData
from ..utils.projection import project_coordinates
from ..config import settings

logger = logging.getLogger(__name__)

# Constants
COMMUNE_NAME = "COM. SAINT LOUIS"
POPULATION_COLUMN = "Population_2023"
CONSTANT_CARTES_DIVISOR = 100
CONSTANT_PRICE_PER_CARTE = 5000
THRESHOLD_VISIT_POPULATION = 1000

class DataService:
    """Service for processing and caching Saint-Louis data.
    
    This service manages data loading from Excel, processing, coordinate
    projection, and statistics calculation.
    """
    
    def __init__(self):
        """Initialize the data service with empty cache."""
        self._cached_data: List[Dict[str, Any]] = []
        self._is_loaded: bool = False

    @lru_cache(maxsize=1)
    def load_excel_data(self) -> pd.DataFrame:
        """Load and cache Excel data.
        
        Loads data from the Excel file specified in settings.
        Result is cached to avoid repeated file I/O.
        
        Returns:
            DataFrame containing the loaded Excel data
            
        Raises:
            FileNotFoundError: If Excel file doesn't exist
            Exception: If file reading fails
        """
        try:
            logger.info(f"Loading Excel data from {settings.excel_path}")
            df = pd.read_excel(settings.excel_path)
            logger.info(f"Loaded {len(df)} rows from Excel")
            return df
        except FileNotFoundError as e:
            logger.error(f"Excel file not found: {settings.excel_path}")
            raise
        except Exception as e:
            logger.error(f"Error loading Excel data: {e}")
            raise

    def process_saint_louis_data(self) -> List[QuartierData]:
        """Process Saint-Louis data with projection and validation.
        
        Loads data from Excel, filters for Saint-Louis commune,
        projects coordinates to WGS84, and creates QuartierData objects.
        Results are cached to avoid reprocessing.
        
        Returns:
            List of QuartierData objects for Saint-Louis quarters
            
        Processing steps:
            1. Load Excel data
            2. Filter for 'COM. SAINT LOUIS'
            3. Project UTM coordinates to WGS84
            4. Calculate derived metrics (cartes_vendues, montant, visite)
            5. Cache results
        """
        if not self._is_loaded:
            df = self.load_excel_data()
            
            # Filter for Saint-Louis commune
            df_sl = df[df['COMMUNE'] == COMMUNE_NAME].copy()
            logger.info(f"Filtered {len(df_sl)} Saint-Louis rows")

            processed_data = []
            for _, row in df_sl.iterrows():
                try:
                    x, y = row.get('COORD_X'), row.get('COORD_Y')
                    
                    # Verify coordinates are valid
                    if pd.notna(x) and pd.notna(y):
                        # Project coordinates from UTM to WGS84
                        lat, lng = project_coordinates(float(x), float(y))
                        
                        # Extract population with fallback to 0
                        population = int(row.get(POPULATION_COLUMN, 0) or 0)

                        # Calculate derived metrics (business logic)
                        cartes_vendues = population // CONSTANT_CARTES_DIVISOR
                        montant = cartes_vendues * CONSTANT_PRICE_PER_CARTE
                        visite = population > THRESHOLD_VISIT_POPULATION

                        quartier_name = row.get('LOCALITE') or row.get('quartier') or 'Inconnu'
                        urbain_rural_value = row.get('Urbaine_Rurale')
                        if pd.isna(urbain_rural_value) or not isinstance(urbain_rural_value, str):
                            urbain_rural_value = 'URBAIN'

                        # Create quartier data object
                        quartier_data = QuartierData(
                            quartier=quartier_name,
                            latitude=lat,
                            longitude=lng,
                            population=population,
                            urbain_rural=urbain_rural_value,
                            cartes_vendues=cartes_vendues,
                            montant=montant,
                            visite=visite,
                            progression=75
                        )
                        processed_data.append(quartier_data.dict())
                except Exception as e:
                    logger.warning(f"Error processing row: {e}")
                    continue

            self._cached_data = processed_data
            self._is_loaded = True
            logger.info(f"Processed {len(processed_data)} valid data points")

        return [QuartierData(**item) for item in self._cached_data]

    def get_stats(self) -> Dict[str, Any]:
        """Calculate general statistics from processed data.
        
        Computes aggregate statistics including:
        - Total population across quarters
        - Number of unique quarters
        - Total sales amount
        - Number of visited quarters
        - Coverage percentage
        
        Returns:
            Dictionary with statistics keys and numeric values.
            Returns empty dict if no data available.
        """
        data = self.process_saint_louis_data()
        if not data:
            logger.warning("No data available for statistics calculation")
            return {}

        total_population = sum(item.population for item in data)
        unique_quarters = len(set(item.quartier for item in data))
        total_sales = sum(item.montant for item in data)
        visited_quarters = sum(1 for item in data if item.visite)
        coverage_pct = round(visited_quarters / len(data) * 100, 1) if data else 0

        return {
            "population_totale": total_population,
            "quartiers_count": unique_quarters,
            "ventes_total": total_sales,
            "visites_total": visited_quarters,
            "activites_total": 0,
            "couverture_pct": coverage_pct
        }

# Global service instance
data_service = DataService()
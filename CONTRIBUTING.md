# Bonnes Pratiques - SIG Saint-Louis

Guide des conventions et pratiques recommandées pour le développement du projet SIG Saint-Louis.

## 📝 Conventions de Code

### Style de Code Python

Nous suivons **PEP 8** avec des extensions pour la clarté:

#### Imports
```python
# ✅ BON - Groupés et organisés
"""Module docstring."""

import logging
from pathlib import Path
from typing import List, Optional

import pandas as pd
from fastapi import APIRouter

from ..config import settings
from ..models.data import QuartierData
```

```python
# ❌ MAUVAIS - Désorganisé
from fastapi import APIRouter
import logging
from ..config import settings
import pandas as pd
from ..models.data import QuartierData
from pathlib import Path
```

#### Nommage
```python
# ✅ Functions and variables - snake_case
def process_saint_louis_data():
    cached_data = []
    
# ✅ Classes - PascalCase
class DataService:
    pass

# ✅ Constants - UPPER_SNAKE_CASE
COMMUNE_NAME = "COM. SAINT LOUIS"
CACHE_TTL = 3600

# ✅ Private methods - _leading_underscore
def _validate_coordinates(x, y):
    pass
```

### Docstrings

Nous utilisons le format **Google style** pour les docstrings:

#### Module docstring
```python
\"\"\"Single-line module description.

Multi-line explanation if needed.
This provides context about what the module does.
\"\"\"
```

#### Function docstring
```python
def project_coordinates(x: float, y: float) -> Tuple[float, float]:
    \"\"\"Short description of what the function does.
    
    Longer explanation with details about the algorithm,
    business logic, or important behavior.
    
    Args:
        x: Description of x parameter
        y: Description of y parameter
        
    Returns:
        Description of return value (lat, lng)
        
    Raises:
        ValueError: When coordinates are None
        
    Example:
        >>> lat, lng = project_coordinates(488000, 1700000)
        >>> print(f\"Coordinates: {lat}, {lng}\")
    \"\"\"
```

#### Class docstring
```python
class DataService:
    \"\"\"Service for processing and caching Saint-Louis data.
    
    This service manages data loading from Excel, processing,
    coordinate projection, and statistics calculation.
    
    Attributes:
        _cached_data: List of cached processed data
        _is_loaded: Flag indicating if data is loaded
    \"\"\"
```

### Type Hints

Utiliser les type hints pour **TOUTES** les fonctions:

```python
# ✅ BON
def get_stats(self) -> Dict[str, Any]:
    \"\"\"Calculate statistics.\"\"\"
    data: List[QuartierData] = self.process_saint_louis_data()
    total: int = sum(item.population for item in data)
    return {\"total_population\": total}

# ❌ MAUVAIS
def get_stats(self):
    \"\"\"Calculate statistics.\"\"\"
    data = self.process_saint_louis_data()
    return {\"total_population\": sum(item.population for item in data)}
```

### Error Handling

```python
# ✅ BON - Exceptions spécifiques
try:
    df = pd.read_excel(settings.excel_path)
except FileNotFoundError as e:
    logger.error(f\"Excel file not found: {settings.excel_path}\")
    raise HTTPException(status_code=500, detail=\"File not found\")
except Exception as e:
    logger.error(f\"Unexpected error: {e}\")
    raise HTTPException(status_code=500, detail=\"Server error\")

# ❌ MAUVAIS - Catching all exceptions
try:
    df = pd.read_excel(settings.excel_path)
except:
    raise HTTPException(status_code=500, detail=\"Error\")
```

## 🏗️ Architecture

### Structure des fichiers

```
app/
├── __init__.py
├── main.py                  # Application FastAPI
├── config.py               # Configuration
├── database.py             # ORM et modèles DB
├── models/
│   ├── __init__.py
│   └── data.py            # Modèles Pydantic
├── routes/
│   ├── __init__.py
│   ├── data.py
│   ├── ventes.py
│   ├── visites.py
│   └── activites.py
├── services/
│   ├── __init__.py
│   └── data_service.py    # Logique métier
└── utils/
    ├── __init__.py
    └── projection.py       # Utilitaires
```

### Responsabilités des couches

```
Routes (API Layer)
├─ Validation des entrées
├─ Appel aux services
├─ Gestion des erreurs HTTP
└─ Sérialisation JSON

Services (Business Logic)
├─ Logique métier
├─ Traitement des données
├─ Contrôle du caché
└─ Appel aux utilitaires

Utils (Helper Functions)
├─ Fonctions réutilisables
├─ Pas de logique métier
└─ Tests unitaires simples

Models (Data Structure)
├─ Validation Pydantic
├─ Sérialisation/Désérialisation
└─ Documentation de l'API
```

## 📊 Modèles Pydantic

### Création de modèles

```python
from pydantic import BaseModel, Field, validator
from typing import Optional

class MonModele(BaseModel):
    \"\"\"Description du modèle.\"\"\"
    
    # Champs obligatoires avec descriptions
    nom: str = Field(..., min_length=1, description=\"Nom du quartier\")
    population: int = Field(..., ge=0, description=\"Population count\")
    
    # Champs optionnels avec valeurs par défaut
    description: Optional[str] = Field(None, description=\"Optional description\")
    actif: bool = Field(default=True, description=\"Active status\")
    
    @validator('nom')
    def nom_non_vide(cls, v):
        \"\"\"Valider que le nom n'est pas vide.\"\"\"
        if not v or v.strip() == '':
            raise ValueError('Name cannot be empty')
        return v

    class Config:
        \"\"\"Pydantic configuration.\"\"\"
        json_schema_extra = {
            \"example\": {
                \"nom\": \"Sor\",
                \"population\": 45000,
                \"description\": \"Central neighborhood\",
                \"actif\": True
            }
        }
```

## 🔒 Sécurité

### Variables Sensibles

```python
# ✅ BON - Utiliser .env
from .config import settings

db_url = settings.database_url  # Chargé depuis .env

# ❌ MAUVAIS - Écrire en dur
db_url = "postgresql://user:password@localhost/db"
```

### Validation Input

```python
# ✅ BON - Valider les entrées utilisateur
@router.post(\"/data\")
async def create_data(data: QuartierData):  # Validé par Pydantic
    # data est garanti d'être valide
    return data

# ❌ MAUVAIS - Pas de validation
@router.post(\"/data\")
async def create_data(request: Request):
    data = await request.json()  # Pas validé!
    return data
```

## 📝 Logging

### Utilisation du logging

```python
import logging

logger = logging.getLogger(__name__)

# ✅ BON - Logging structuré
logger.info(f\"Processing {len(data)} rows\")
logger.warning(f\"Invalid row: {row_index}\")
logger.error(f\"Database connection failed: {error_msg}\")

# ❌ MAUVAIS
print(\"Processing data\")  # Ne pas utiliser print en production!
logger.error(error_msg, exc_info=True)  # Incomplet
```

### Niveaux de Logging

- `DEBUG`: Informations détaillées pour diagnostiquer les problèmes
- `INFO`: Confirmations que tout fonctionne comme prévu
- `WARNING`: Quelque chose d'inattendu ou problème mineur
- `ERROR`: Erreur grave, mais le logiciel fonctionne
- `CRITICAL`: Erreur très grave, le logiciel peut arrêter

## 🧪 Questions à poser avant de coder

1. **Validation**: Comment valider les entrées?
2. **Performance**: Y a-t-il des données volumineuses?
3. **Erreurs**: Quels cas d'erreur existent?
4. **Logging**: Quels événements logger?
5. **Cache**: Peut-on cachera les résultats?
6. **Type hints**: Les types sont-ils clairs?
7. **Docstrings**: Quelqu'un d'autre comprendra-t-il ton code?

## ✅ Checklist Avant Commit

- [ ] Type hints sur toutes les fonctions
- [ ] Docstrings complètement remplies
- [ ] Pas de `print()` en code de production
- [ ] Erreurs traitées spécifiquement
- [ ] Logging des événements importants
- [ ] Variables sensibles en .env
- [ ] Code formaté selon PEP 8
- [ ] Pas de code mort ou de TODO oubliés
- [ ] Variable names clairs et explicites
- [ ] Fonctions avec une seule responsabilité

## 🔄 Processus de Développement

### Ajouter une nouvelle route

1. **Créer le modèle** dans `models/data.py`
```python
class MaRequete(BaseModel):
    \"\"\"Description.\"\"\"
    champ: str = Field(..., description=\"...\")
```

2. **Créer le service** dans `services/data_service.py`
```python
def ma_logique(self, data: MaRequete) -> dict:
    \"\"\"Description.\"\"\"
    # Logique unique de l'application
    return result
```

3. **Créer la route** dans `routes/mon_endpoint.py`
```python
@router.post(\"/mon-endpoint\")
async def mon_endpoint(data: MaRequete):
    \"\"\"Description courte.\"\"\"
    try:
        result = service.ma_logique(data)
        return result
    except Exception as e:
        logger.error(f\"Error: {e}\")
        raise HTTPException(...)
```

4. **Incorporer la route** dans `main.py`
```python
app.include_router(mon_router, prefix="/api")
```

## 📚 Ressources

- [PEP 8 Style Guide](https://pep8.org/)
- [Google Python Style Guide](https://google.github.io/styleguide/pyguide.html)
- [FastAPI Best Practices](https://fastapi.tiangolo.com/)
- [Pydantic Documentation](https://pydantic-settings.readthedocs.io/)

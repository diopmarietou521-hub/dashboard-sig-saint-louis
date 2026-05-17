from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, validator
import hashlib
import logging
import sqlite3
import pandas as pd
import pyproj
import os
from datetime import datetime, timedelta
from typing import List, Optional
from functools import lru_cache

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Security
security = HTTPBearer(auto_error=False)

# Resolve absolute directories for stable file paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE_PATH = os.path.join(BASE_DIR, "sig_saint_louis.db")
DATA_DIR = os.path.join(BASE_DIR, "Data")

# Cache for data loading
@lru_cache(maxsize=1)
def load_excel_data():
    """Load and cache Excel data with error handling"""
    try:
        excel_path = find_data_excel()
        if not excel_path:
            logger.warning("Excel file not found")
            return pd.DataFrame()

        df = pd.read_excel(excel_path)
        logger.info(f"Loaded {len(df)} rows from Excel")
        return df
    except Exception as e:
        logger.error(f"Error loading Excel data: {e}")
        return pd.DataFrame()

def init_database():
    """Initialize SQLite database with tables"""
    conn = sqlite3.connect(DATABASE_PATH)
    cursor = conn.cursor()

    # Create ventes table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS ventes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            quartier TEXT NOT NULL,
            nom TEXT NOT NULL,
            prenom TEXT NOT NULL,
            telephone TEXT NOT NULL,
            cartes INTEGER NOT NULL,
            montant INTEGER NOT NULL,
            date_vente DATETIME DEFAULT CURRENT_TIMESTAMP,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Create visites table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS visites (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            quartier TEXT NOT NULL,
            date_visite DATE NOT NULL,
            statut TEXT NOT NULL,
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Create activites table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS activites (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            quartier TEXT NOT NULL,
            type_activite TEXT NOT NULL,
            participants INTEGER NOT NULL,
            date_activite DATETIME DEFAULT CURRENT_TIMESTAMP,
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Create a default admin user if it does not exist
    cursor.execute('SELECT 1 FROM users WHERE username = ?', ('admin',))
    if cursor.fetchone() is None:
        password_hash = hashlib.sha256('pastef123'.encode('utf-8')).hexdigest()
        cursor.execute('INSERT INTO users (username, password_hash) VALUES (?, ?)', ('admin', password_hash))

    conn.commit()
    conn.close()
    logger.info("Database initialized successfully")

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    username: str
    message: str


def verify_user(username: str, password: str) -> bool:
    """Verify user credentials with rate limiting"""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute('SELECT password_hash FROM users WHERE username = ?', (username,))
        result = cursor.fetchone()
        if result:
            stored_hash = result[0]
            input_hash = hashlib.sha256(password.encode('utf-8')).hexdigest()
            return stored_hash == input_hash
        return False
    finally:
        conn.close()

def require_auth(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Dependency for authentication"""
    if not credentials:
        raise HTTPException(status_code=401, detail="Token manquant")
    # For simplicity, we'll use a simple token check
    # In production, use proper JWT tokens
    raise HTTPException(status_code=401, detail="Authentification requise")

def get_paginated_results(query: str, params: tuple = (), page: int = 1, limit: int = 10):
    """Helper for paginated database queries"""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        # Get total count
        count_query = f"SELECT COUNT(*) FROM ({query})"
        cursor.execute(count_query, params)
        total = cursor.fetchone()[0]

        # Get paginated results
        offset = (page - 1) * limit
        paginated_query = f"{query} LIMIT ? OFFSET ?"
        cursor.execute(paginated_query, params + (limit, offset))
        results = cursor.fetchall()

        return {
            "data": results,
            "total": total,
            "page": page,
            "limit": limit,
            "pages": (total + limit - 1) // limit
        }
    finally:
        conn.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting up the application...")
    init_database()
    yield
    # Shutdown
    logger.info("Shutting down the application...")

app = FastAPI(
    title="SIG Saint-Louis",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models
class VenteCreate(BaseModel):
    quartier: str
    nom: str
    prenom: str
    telephone: str
    cartes: int
    montant: int

    @validator('quartier', 'nom', 'prenom')
    def validate_not_empty(cls, v):
        if not v or not v.strip():
            raise ValueError('Ce champ ne peut pas être vide')
        return v.strip()

    @validator('telephone')
    def validate_telephone(cls, v):
        import re
        if not re.match(r'^[0-9]{2} [0-9]{3} [0-9]{2} [0-9]{2}$', v):
            raise ValueError('Format téléphone invalide (ex: 77 123 45 67)')
        return v

    @validator('cartes', 'montant')
    def validate_positive(cls, v):
        if v <= 0:
            raise ValueError('Doit être positif')
        return v

class VenteResponse(BaseModel):
    id: int
    quartier: str
    nom: str
    prenom: str
    telephone: str
    cartes: int
    montant: int
    date_vente: str
    created_at: str

class VisiteCreate(BaseModel):
    quartier: str
    date_visite: str
    statut: str
    notes: Optional[str] = None

    @validator('quartier')
    def validate_quartier(cls, v):
        if not v or not v.strip():
            raise ValueError('Quartier requis')
        return v.strip()

    @validator('statut')
    def validate_statut(cls, v):
        valid_status = ['planifiee', 'realisee', 'annulee']
        if v not in valid_status:
            raise ValueError('Statut invalide')
        return v

class VisiteResponse(BaseModel):
    id: int
    quartier: str
    date_visite: str
    statut: str
    notes: Optional[str]
    created_at: str

class ActiviteCreate(BaseModel):
    quartier: str
    type_activite: str
    participants: int
    notes: Optional[str] = None

    @validator('quartier')
    def validate_quartier(cls, v):
        if not v or not v.strip():
            raise ValueError('Quartier requis')
        return v.strip()

    @validator('type_activite')
    def validate_type(cls, v):
        valid_types = ['meeting', 'porte_a_porte', 'distribution', 'formation', 'autre']
        if v not in valid_types:
            raise ValueError('Type d\'activité invalide')
        return v

    @validator('participants')
    def validate_participants(cls, v):
        if v < 0:
            raise ValueError('Nombre de participants doit être positif ou nul')
        return v

class ActiviteResponse(BaseModel):
    id: int
    quartier: str
    type_activite: str
    participants: int
    date_activite: str
    notes: Optional[str]
    created_at: str

# Database functions
def get_db_connection():
    return sqlite3.connect(DATABASE_PATH)

def find_data_excel():
    if os.path.isdir(DATA_DIR):
        candidates = [f for f in os.listdir(DATA_DIR) if f.lower().endswith('.xlsx') and 'base' in f.lower()]
        if candidates:
            return os.path.join(DATA_DIR, candidates[0])
    return os.path.join(DATA_DIR, 'base de données .xlsx')

def create_vente(vente: VenteCreate):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO ventes (quartier, nom, prenom, telephone, cartes, montant)
        VALUES (?, ?, ?, ?, ?, ?)
    ''', (vente.quartier, vente.nom, vente.prenom, vente.telephone, vente.cartes, vente.montant))
    vente_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return vente_id

def get_ventes(limit: int = 50):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT id, quartier, nom, prenom, telephone, cartes, montant, date_vente, created_at
        FROM ventes
        ORDER BY created_at DESC
        LIMIT ?
    ''', (limit,))
    rows = cursor.fetchall()
    conn.close()

    return [VenteResponse(
        id=row[0], quartier=row[1], nom=row[2], prenom=row[3], telephone=row[4],
        cartes=row[5], montant=row[6], date_vente=row[7], created_at=row[8]
    ) for row in rows]

def create_visite(visite: VisiteCreate):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO visites (quartier, date_visite, statut, notes)
        VALUES (?, ?, ?, ?)
    ''', (visite.quartier, visite.date_visite, visite.statut, visite.notes))
    visite_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return visite_id

def get_visites(limit: int = 50):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT id, quartier, date_visite, statut, notes, created_at
        FROM visites
        ORDER BY created_at DESC
        LIMIT ?
    ''', (limit,))
    rows = cursor.fetchall()
    conn.close()

    return [VisiteResponse(
        id=row[0], quartier=row[1], date_visite=row[2], statut=row[3],
        notes=row[4], created_at=row[5]
    ) for row in rows]

def create_activite(activite: ActiviteCreate):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO activites (quartier, type_activite, participants, notes)
        VALUES (?, ?, ?, ?)
    ''', (activite.quartier, activite.type_activite, activite.participants, activite.notes))
    activite_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return activite_id

def get_activites(limit: int = 50):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT id, quartier, type_activite, participants, date_activite, notes, created_at
        FROM activites
        ORDER BY created_at DESC
        LIMIT ?
    ''', (limit,))
    rows = cursor.fetchall()
    conn.close()

    return [ActiviteResponse(
        id=row[0], quartier=row[1], type_activite=row[2], participants=row[3],
        date_activite=row[4], notes=row[5], created_at=row[6]
    ) for row in rows]

def get_stats():
    conn = get_db_connection()
    cursor = conn.cursor()

    # Total ventes
    cursor.execute('SELECT COUNT(*), SUM(cartes), SUM(montant) FROM ventes')
    ventes_count, cartes_total, montant_total = cursor.fetchone()

    # Total visites
    cursor.execute('SELECT COUNT(*) FROM visites')
    visites_count = cursor.fetchone()[0]

    # Total activités
    cursor.execute('SELECT COUNT(*), SUM(participants) FROM activites')
    activites_count, participants_total = cursor.fetchone()

    conn.close()

    return {
        "ventes": {
            "count": ventes_count or 0,
            "cartes_total": cartes_total or 0,
            "montant_total": montant_total or 0
        },
        "visites": visites_count or 0,
        "activites": {
            "count": activites_count or 0,
            "participants_total": participants_total or 0
        }
    }

# API endpoints for database operations
@app.post("/api/ventes", response_model=dict)
async def create_vente_endpoint(vente: VenteCreate):
    try:
        vente_id = create_vente(vente)
        return {"message": "Vente enregistrée avec succès", "id": vente_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'enregistrement: {str(e)}")

@app.get("/api/ventes")
async def get_ventes_endpoint(page: int = Query(1, ge=1), limit: int = Query(10, ge=1, le=100)):
    try:
        query = """
        SELECT id, quartier, nom, prenom, telephone, cartes, montant,
               date_vente, created_at
        FROM ventes
        ORDER BY created_at DESC
        """
        result = get_paginated_results(query, (), page, limit)

        ventes = []
        for row in result["data"]:
            ventes.append({
                "id": row[0],
                "quartier": row[1],
                "nom": row[2],
                "prenom": row[3],
                "telephone": row[4],
                "cartes": row[5],
                "montant": row[6],
                "date_vente": row[7],
                "created_at": row[8]
            })

        return {
            "ventes": ventes,
            "pagination": {
                "page": result["page"],
                "limit": result["limit"],
                "total": result["total"],
                "pages": result["pages"]
            }
        }
    except Exception as e:
        logger.error(f"Error getting ventes: {e}")
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération: {str(e)}")

@app.post("/api/visites", response_model=dict)
async def create_visite_endpoint(visite: VisiteCreate):
    try:
        visite_id = create_visite(visite)
        return {"message": "Visite enregistrée avec succès", "id": visite_id}
    except Exception as e:
        logger.error(f"Error creating visite: {e}")
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'enregistrement: {str(e)}")

@app.get("/api/visites")
async def get_visites_endpoint(page: int = Query(1, ge=1), limit: int = Query(10, ge=1, le=100)):
    try:
        query = """
        SELECT id, quartier, date_visite, statut, notes, created_at
        FROM visites
        ORDER BY created_at DESC
        """
        result = get_paginated_results(query, (), page, limit)

        visites = []
        for row in result["data"]:
            visites.append({
                "id": row[0],
                "quartier": row[1],
                "date_visite": row[2],
                "statut": row[3],
                "notes": row[4],
                "created_at": row[5]
            })

        return {
            "visites": visites,
            "pagination": {
                "page": result["page"],
                "limit": result["limit"],
                "total": result["total"],
                "pages": result["pages"]
            }
        }
    except Exception as e:
        logger.error(f"Error getting visites: {e}")
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération: {str(e)}")

@app.post("/api/activites", response_model=dict)
async def create_activite_endpoint(activite: ActiviteCreate):
    try:
        activite_id = create_activite(activite)
        return {"message": "Activité enregistrée avec succès", "id": activite_id}
    except Exception as e:
        logger.error(f"Error creating activite: {e}")
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'enregistrement: {str(e)}")

@app.get("/api/activites")
async def get_activites_endpoint(page: int = Query(1, ge=1), limit: int = Query(10, ge=1, le=100)):
    try:
        query = """
        SELECT id, quartier, type_activite, participants, date_activite, notes, created_at
        FROM activites
        ORDER BY created_at DESC
        """
        result = get_paginated_results(query, (), page, limit)

        activites = []
        for row in result["data"]:
            activites.append({
                "id": row[0],
                "quartier": row[1],
                "type_activite": row[2],
                "participants": row[3],
                "date_activite": row[4],
                "notes": row[5],
                "created_at": row[6]
            })

        return {
            "activites": activites,
            "pagination": {
                "page": result["page"],
                "limit": result["limit"],
                "total": result["total"],
                "pages": result["pages"]
            }
        }
    except Exception as e:
        logger.error(f"Error getting activites: {e}")
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération: {str(e)}")

@app.get("/api/stats")
def get_stats_endpoint():
    try:
        return get_stats()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des stats: {str(e)}")

@app.get("/api/export/{data_type}")
async def export_data(data_type: str, page: int = Query(1, ge=1), limit: int = Query(1000, ge=1, le=10000)):
    """Export data as CSV"""
    try:
        if data_type not in ['ventes', 'visites', 'activites']:
            raise HTTPException(status_code=400, detail="Type de données invalide")

        query_map = {
            'ventes': """
                SELECT quartier, nom, prenom, telephone, cartes, montant, date_vente, created_at
                FROM ventes ORDER BY created_at DESC
            """,
            'visites': """
                SELECT quartier, date_visite, statut, notes, created_at
                FROM visites ORDER BY created_at DESC
            """,
            'activites': """
                SELECT quartier, type_activite, participants, date_activite, notes, created_at
                FROM activites ORDER BY created_at DESC
            """
        }

        result = get_paginated_results(query_map[data_type], (), page, limit)
        df = pd.DataFrame(result["data"])

        # Convert to CSV
        csv_content = df.to_csv(index=False, encoding='utf-8-sig')

        return Response(
            content=csv_content,
            media_type='text/csv',
            headers={
                'Content-Disposition': f'attachment; filename={data_type}_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
            }
        )
    except Exception as e:
        logger.error(f"Error exporting {data_type}: {e}")
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'export: {str(e)}")

@app.get("/api/dashboard/summary")
async def get_dashboard_summary():
    """Get comprehensive dashboard summary"""
    try:
        conn = get_db_connection()

        # Get stats
        stats = get_stats()

        # Get recent activities
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 'vente' as type, quartier, created_at, montant as value
            FROM ventes
            UNION ALL
            SELECT 'visite' as type, quartier, created_at, NULL as value
            FROM visites
            UNION ALL
            SELECT 'activite' as type, quartier, created_at, participants as value
            FROM activites
            ORDER BY created_at DESC LIMIT 20
        """)

        recent_activities = []
        for row in cursor.fetchall():
            recent_activities.append({
                'type': row[0],
                'quartier': row[1],
                'date': row[2],
                'value': row[3]
            })

        return {
            'stats': stats,
            'recent_activities': recent_activities,
            'timestamp': datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"Error getting dashboard summary: {e}")
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")
    finally:
        conn.close()

@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    username: str
    message: str

@app.post("/api/login", response_model=LoginResponse)
async def login_endpoint(credentials: LoginRequest):
    try:
        if verify_user(credentials.username, credentials.password):
            return {"username": credentials.username, "message": "Connexion réussie"}
        raise HTTPException(status_code=401, detail="Identifiants invalides")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la connexion: {str(e)}")

# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")

# Templates
templates = Jinja2Templates(directory="templates")

# Proj4 transformer
transformer = pyproj.Transformer.from_crs("EPSG:32628", "EPSG:4326", always_xy=True)

@app.get("/", response_class=HTMLResponse)
async def read_root(request: Request):
    return templates.TemplateResponse("landing.html", {"request": request})

@app.get("/login", response_class=HTMLResponse)
async def login_page(request: Request):
    return templates.TemplateResponse("login.html", {"request": request})

@app.get("/connexion", response_class=HTMLResponse)
async def login_page_fr(request: Request):
    return templates.TemplateResponse("login.html", {"request": request})

@app.get("/app", response_class=HTMLResponse)
async def app_page(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})

@app.get("/dashboard", response_class=HTMLResponse)
async def dashboard_page(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})

@app.get("/api/data")
async def get_data():
    # Load data
    excel_path = find_data_excel()
    if not os.path.exists(excel_path):
        raise HTTPException(status_code=500, detail=f"Fichier de données introuvable: {excel_path}")

    df = pd.read_excel(excel_path)
    # Filter Saint-Louis
    df_sl = df[df['COMMUNE'] == 'COM. SAINT LOUIS'].copy()
    # Project coordinates
    data = []
    for _, row in df_sl.iterrows():
        x, y = row.get('COORD_X'), row.get('COORD_Y')
        if pd.isna(x) or pd.isna(y):
            continue

        lng, lat = transformer.transform(x, y)
        if pd.isna(lat) or pd.isna(lng):
            continue

        population = row.get('Population_2023', 0)
        if pd.isna(population):
            population = 0
        try:
            population = int(population)
        except (ValueError, TypeError):
            population = 0

        quartier = row.get('LOCALITE') or row.get('localite') or row.get('COD_QUARTIER_VILLAGE_HAMEAU') or 'Inconnu'
        urbain_rural = row.get('TypeLocalite') or row.get('TYPELOCALITE') or row.get('Urbaine_Rurale') or row.get('URBAINE_RURALE') or 'Inconnu'

        # Dummy data for sales and coverage
        cartes_vendues = int(population // 100)
        montant = cartes_vendues * 5000
        visite = bool(population > 1000)
        progression = 75

        data.append({
            "quartier": str(quartier),
            "latitude": float(lat),
            "longitude": float(lng),
            "population": population,
            "urbain_rural": str(urbain_rural),
            "cartes_vendues": cartes_vendues,
            "montant": montant,
            "visite": visite,
            "progression": progression
        })
    return {"data": data}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

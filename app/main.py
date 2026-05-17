"""Main FastAPI application for SIG Saint-Louis.

This module initializes and configures the FastAPI application,
including middleware, routes, and startup/shutdown events.
"""

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, Response
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import urllib.request

from .config import settings
from .routes.data import router as data_router
from .routes.ventes import router as ventes_router
from .routes.visites import router as visites_router
from .routes.activites import router as activites_router

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler("app.log")
    ]
)

logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application lifecycle events.
    
    Handles startup and shutdown events for the FastAPI application.
    
    Args:
        app: FastAPI application instance
    """
    # Startup
    logger.info("Starting SIG Saint-Louis API")
    yield
    # Shutdown
    logger.info("Shutting down SIG Saint-Louis API")

# Create FastAPI application
app = FastAPI(
    title=settings.app_name,
    description="API for Saint-Louis Geographic Information System (SIG)",
    version="1.0.0",
    debug=settings.debug,
    lifespan=lifespan
)

# Add CORS middleware
# Note: In production, restrict origins to specific domains
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins.split(",") if settings.cors_origins else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logger.info(f"CORS origins allowed: {settings.cors_origins}")

# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")

# Initialize templates
templates = Jinja2Templates(directory="templates")

# Include API routers
app.include_router(data_router, prefix="/api", tags=["Data"])
app.include_router(ventes_router, prefix="/api", tags=["Sales"])
app.include_router(visites_router, prefix="/api", tags=["Visits"])
app.include_router(activites_router, prefix="/api", tags=["Activities"])

@app.get("/", response_class=HTMLResponse)
async def read_root(request: Request) -> str:
    """Serve the landing page for the application."""
    return templates.TemplateResponse("landing.html", {"request": request})

@app.get("/login", response_class=HTMLResponse)
async def login_page(request: Request) -> str:
    """Serve the login and dashboard shell page."""
    return templates.TemplateResponse("index.html", {"request": request})

@app.get("/app", response_class=HTMLResponse)
async def app_page(request: Request) -> str:
    """Serve the application dashboard page."""
    return templates.TemplateResponse("index.html", {"request": request})

@app.get("/dashboard", response_class=HTMLResponse)
async def dashboard_page(request: Request) -> str:
    """Serve the dashboard alias route for compatibility."""
    return templates.TemplateResponse("index.html", {"request": request})

@app.get("/tiles/{z}/{x}/{y}.png")
def tile_proxy(z: int, x: int, y: int):
    """Proxy OSM tile requests through the local backend.

    Include a descriptive `User-Agent` and a `Referer` header so OSM
    volunteer tile servers can identify legitimate usage and avoid
    returning the "Access blocked" placeholder image.
    """
    tile_url = f"https://tile.openstreetmap.org/{z}/{x}/{y}.png"
    # Use a safe, descriptive user-agent and referer per OSM tile usage policy
    req = urllib.request.Request(tile_url, headers={
        'User-Agent': f"SIG-Saint-Louis/1.0 (+http://localhost:{settings.api_port})",
        'Referer': f"http://localhost:{settings.api_port}/",
    })
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            content = response.read()
            headers = dict(response.getheaders())
            return Response(content=content, media_type='image/png', headers={
                'Cache-Control': headers.get('Cache-Control', 'max-age=3600'),
                'Expires': headers.get('Expires', ''),
            })
    except urllib.error.HTTPError as http_err:
        raise HTTPException(status_code=http_err.code, detail=str(http_err))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Tile proxy error: {exc}")

@app.post("/api/login")
async def api_login(credentials: dict):
    """Validate login credentials for the UI."""
    username = credentials.get("username")
    password = credentials.get("password")
    if username == settings.auth_username and password == settings.auth_password:
        return {"username": username, "status": "success"}

    raise HTTPException(status_code=401, detail="Identifiants invalides")

@app.get("/health")
async def health_check() -> dict:
    """Health check endpoint.
    
    Verifies that the API is running and accessible.
    
    Returns:
        Dictionary with health status
    """
    return {
        "status": "healthy",
        "service": settings.app_name,
        "debug": settings.debug
    }

if __name__ == "__main__":
    """Run the FastAPI application."""
    uvicorn.run(
        "app.main:app",
        host=settings.api_host,
        port=settings.api_port,
        reload=settings.debug,
        log_level=settings.log_level.lower()
    )
"""Configuration management for SIG Saint-Louis application.

This module handles all application settings loaded from environment variables
and .env files using Pydantic settings.
"""

import os
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application configuration settings.
    
    Attributes:
        app_name: Name of the application
        debug: Debug mode flag
        database_url: Database connection string
        excel_path: Path to Excel data file
        cache_ttl: Cache time-to-live in seconds
        api_host: API server host address
        api_port: API server port
        cors_origins: CORS allowed origins
        log_level: Logging level
        auth_username: Default login username for the UI
        auth_password: Default login password for the UI
    """
    
    app_name: str = "SIG Saint-Louis API"
    debug: bool = False
    database_url: str = "postgresql://user:password@localhost/sig_saint_louis"
    excel_path: str = "Data/base de données .xlsx"
    cache_ttl: int = 3600  # 1 hour
    api_host: str = "127.0.0.1"
    api_port: int = 8000
    cors_origins: Optional[str] = "*"
    log_level: str = "INFO"
    auth_username: str = "admin"
    auth_password: str = "pastef123"

    class Config:
        """Pydantic configuration."""
        env_file = ".env"
        case_sensitive = False


# Global settings instance
settings = Settings()
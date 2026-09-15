import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List

class Settings(BaseSettings):
    APP_NAME: str = "ResQ AI Disaster Management & Response API"
    APP_ENV: str = "development"
    DEBUG: bool = True

    # Google Maps & AI Keys
    GOOGLE_MAPS_API_KEY: str = ""
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.7-flash"

    # Database
    DATABASE_URL: str = "postgresql+psycopg://postgres:postgres@localhost:5432/disaster_response"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # Admin Operational Location (Hiriyur, Karnataka)
    ADMIN_CONTACT_PHONE: str = "7892300541"
    ADMIN_LOCATION_NAME: str = "Hiriyur, Karnataka"
    ADMIN_LATITUDE: float = 13.9454
    ADMIN_LONGITUDE: float = 76.6186

    # Tiptur Demo Reference Geography
    TIPTUR_DEMO_LOCATION_NAME: str = "Tiptur, Karnataka"
    TIPTUR_DEMO_LATITUDE: float = 13.2555
    TIPTUR_DEMO_LONGITUDE: float = 76.4777

    # SMS Alerting Configuration
    SMS_ENABLED: bool = True
    SMS_PROVIDER: str = "mock"
    SMS_API_KEY: str = ""
    SMS_API_SECRET: str = ""
    SMS_SENDER_ID: str = "RESQAI"
    SMS_GATEWAY_URL: str = ""

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

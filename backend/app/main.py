from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base
import app.models  # Register ORM models

# Import API routes
from app.api.routes import (
    health,
    auth,
    users,
    agencies,
    incidents,
    responders,
    contributors,
    outcomes,
    notifications,
    volunteers,
    assignments,
    resources,
    audit,
    ai,
    matching,
    gis,
    ws,
    risk_zones,
    preparedness,
    alerts,
    weather,
    sachet_cap,
    shelters,
    damage,
    relief,
    recovery,
    analytics,
)
from app.core.middleware import SecurityHeadersMiddleware, LightweightRateLimitMiddleware

# Initialize Database Tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    description="ResQ AI — AI-Powered Disaster Management & Response Coordination Platform API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Configure Security & CORS Middlewares
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(LightweightRateLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Static Uploads Directory
import os
from fastapi.staticfiles import StaticFiles
UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "uploads"))
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Mount Routers
app.include_router(health.router, prefix="/api")
app.include_router(auth.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(agencies.router, prefix="/api")
app.include_router(incidents.router, prefix="/api")
app.include_router(outcomes.router, prefix="/api")
app.include_router(responders.router, prefix="/api")
app.include_router(contributors.router, prefix="/api")
app.include_router(notifications.router, prefix="/api")
app.include_router(volunteers.router, prefix="/api")
app.include_router(assignments.router, prefix="/api")
app.include_router(resources.router, prefix="/api")
app.include_router(audit.router, prefix="/api")
app.include_router(ai.router, prefix="/api")
app.include_router(matching.router, prefix="/api")
app.include_router(gis.router, prefix="/api")
app.include_router(ws.router, prefix="/api")
app.include_router(risk_zones.router, prefix="/api")
app.include_router(preparedness.router, prefix="/api")
app.include_router(sachet_cap.router, prefix="/api")
app.include_router(alerts.router, prefix="/api")
app.include_router(weather.router, prefix="/api")
app.include_router(shelters.router, prefix="/api")
app.include_router(damage.router, prefix="/api")
app.include_router(relief.router, prefix="/api")
app.include_router(recovery.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")

@app.get("/")
def root():
    return {
        "message": "Welcome to ResQ AI Disaster Management & Response Platform API",
        "docs": "/docs",
        "health": "/api/health",
    }

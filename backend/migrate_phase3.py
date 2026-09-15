import logging
from app.core.database import engine, Base
import app.models  # Ensures all ORM models are registered

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def migrate():
    logger.info("Migrating database schema for Phase 3 (RiskZones, PreparednessPlans, PreparednessChecklistItems, Alerts)...")
    Base.metadata.create_all(bind=engine)
    logger.info("Phase 3 database tables verified and created successfully.")

if __name__ == "__main__":
    migrate()

import logging
from app.core.database import engine, Base
import app.models  # Ensures all ORM models (including DamageAssessment, ReliefRequest, and RecoveryTask) are registered

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def migrate():
    logger.info("Migrating database schema for Phase 5 (DamageAssessment, ReliefRequest, RecoveryTask)...")
    Base.metadata.create_all(bind=engine)
    logger.info("Phase 5 database tables created successfully.")

if __name__ == "__main__":
    migrate()

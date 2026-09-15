import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings

logger = logging.getLogger(__name__)

def create_db_engine():
    # Attempt PostgreSQL Connection first
    try:
        pg_engine = create_engine(
            settings.DATABASE_URL,
            pool_pre_ping=True,
            connect_args={"connect_timeout": 2},
        )
        # Test connection
        with pg_engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info("Successfully connected to PostgreSQL + PostGIS database.")
        return pg_engine
    except Exception as e:
        logger.info(f"PostgreSQL connection unavailable ({e}). Using local SQLite database engine.")
        return create_engine(
            "sqlite:///./disaster_response_dev.db",
            connect_args={"check_same_thread": False},
        )

engine = create_db_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

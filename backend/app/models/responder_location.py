import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, Enum, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.core.spatial import PostGISPoint, coords_to_point

class LocationSource(str, enum.Enum):
    GPS = "GPS"
    DEMO_SIMULATION = "DEMO_SIMULATION"
    MANUAL = "MANUAL"
    EXTERNAL_INTEGRATION = "EXTERNAL_INTEGRATION"

class ResponderLocation(Base):
    __tablename__ = "responder_locations"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    responder_id = Column(String, ForeignKey("responders.id"), nullable=False)
    
    # Dual PostGIS Geometry('POINT', 4326) / SQLite fallback
    location = Column(PostGISPoint(), nullable=False)
    latitude = Column(Float, nullable=False, default=13.2625)
    longitude = Column(Float, nullable=False, default=76.4788)
    accuracy_meters = Column(Float, default=10.0, nullable=False)
    
    source = Column(Enum(LocationSource), default=LocationSource.DEMO_SIMULATION, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)

    responder = relationship("Responder", back_populates="location_history")

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        if "location" not in kwargs and "latitude" in kwargs and "longitude" in kwargs:
            self.location = coords_to_point(kwargs["latitude"], kwargs["longitude"])

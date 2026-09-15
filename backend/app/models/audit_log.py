import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Text, ForeignKey
from app.core.database import Base

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    actor_user_id = Column(String, ForeignKey("users.id"), nullable=True)
    action = Column(String, nullable=False) # e.g. FIRST_ADMIN_CREATED, AGENCY_VERIFIED
    entity_type = Column(String, nullable=False) # e.g. User, Incident, Agency, Responder, Contributor
    entity_id = Column(String, nullable=True)
    details = Column(Text, nullable=True)
    meta_data = Column(Text, nullable=True) # Non-sensitive JSON/context
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    @property
    def timestamp(self) -> datetime:
        return self.created_at

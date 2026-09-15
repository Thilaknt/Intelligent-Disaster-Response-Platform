from abc import ABC, abstractmethod
from typing import Optional
from pydantic import BaseModel

class SMSResult(BaseModel):
    success: bool
    is_demo: bool = True
    provider: str = "mock"
    delivery_status: str = "DEMO_QUEUED"  # "DEMO_QUEUED", "SENT", "DELIVERED", "FAILED"
    phone_number: str
    message: str
    provider_message_id: Optional[str] = None
    error_message: Optional[str] = None

class SMSProvider(ABC):
    @abstractmethod
    async def send_sms(self, phone_number: str, message: str) -> SMSResult:
        """
        Dispatches SMS via provider. Never raises unhandled exceptions.
        """
        pass

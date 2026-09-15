import logging
import uuid
from app.services.sms.base import SMSProvider, SMSResult

logger = logging.getLogger(__name__)

class MockSMSProvider(SMSProvider):
    """
    Simulated demonstration SMS provider.
    Safely queues simulated SMS events, records internal demo trace,
    and never claims real delivery to external cellular carriers.
    """
    async def send_sms(self, phone_number: str, message: str) -> SMSResult:
        msg_id = f"DEMO-SMS-{uuid.uuid4().hex[:10].upper()}"
        logger.info(
            f"[DEMO SMS DISPATCH] ID: {msg_id} | To: {phone_number} | Status: DEMO_QUEUED\n"
            f"--- CONTENT ---\n{message}\n----------------"
        )
        return SMSResult(
            success=True,
            is_demo=True,
            provider="mock_simulation",
            delivery_status="DEMO_QUEUED",
            phone_number=phone_number,
            message=message,
            provider_message_id=msg_id,
            error_message=None
        )

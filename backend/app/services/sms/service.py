import logging
from typing import Optional
from app.core.config import settings
from app.services.sms.base import SMSProvider, SMSResult
from app.services.sms.mock_provider import MockSMSProvider
from app.services.sms.real_provider import GenericHttpSMSProvider

logger = logging.getLogger(__name__)

class SMSService:
    """
    Central SMS Dispatch Service for ResQ AI.
    Selects between Mock / Demo SMS Provider and Real Gateway Provider
    based on configuration without exposing keys or hardcoding secrets.
    Ensures complete failure isolation so that failures never crash callers.
    """
    def __init__(self, provider: Optional[SMSProvider] = None):
        if provider:
            self._provider = provider
        else:
            self._provider = self._resolve_provider()

    def _resolve_provider(self) -> SMSProvider:
        if not settings.SMS_ENABLED or settings.SMS_PROVIDER.lower() == "mock":
            logger.info("Initializing SMSService with MockSMSProvider (DEMO mode).")
            return MockSMSProvider()

        if settings.SMS_PROVIDER.lower() in ("real", "generic_http", "gateway"):
            logger.info("Initializing SMSService with GenericHttpSMSProvider (REAL mode).")
            return GenericHttpSMSProvider(
                api_key=settings.SMS_API_KEY,
                sender_id=settings.SMS_SENDER_ID,
                gateway_url=settings.SMS_GATEWAY_URL
            )

        logger.warning(f"Unknown SMS provider '{settings.SMS_PROVIDER}', falling back to MockSMSProvider.")
        return MockSMSProvider()

    async def send_sms(self, phone_number: str, message: str) -> SMSResult:
        """
        Dispatches SMS via active provider. Guarantees safe execution.
        """
        if not phone_number:
            return SMSResult(
                success=False,
                is_demo=True,
                provider="none",
                delivery_status="FAILED",
                phone_number="",
                message=message,
                error_message="Phone number is empty"
            )

        try:
            return await self._provider.send_sms(phone_number, message)
        except Exception as e:
            logger.error(f"Unhandled exception in SMSService dispatch to {phone_number}: {e}")
            return SMSResult(
                success=False,
                is_demo=True,
                provider="error",
                delivery_status="FAILED",
                phone_number=phone_number,
                message=message,
                error_message=str(e)
            )

# Global singleton
sms_service = SMSService()

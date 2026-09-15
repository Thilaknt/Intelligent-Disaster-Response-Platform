import logging
import httpx
from typing import Optional
from app.services.sms.base import SMSProvider, SMSResult

logger = logging.getLogger(__name__)

class GenericHttpSMSProvider(SMSProvider):
    """
    Real SMS Provider using HTTPS REST/API gateway.
    Configured via SMS_API_KEY, SMS_SENDER_ID, and SMS_GATEWAY_URL.
    """
    def __init__(self, api_key: str, sender_id: str = "RESQAI", gateway_url: Optional[str] = None):
        self.api_key = api_key
        self.sender_id = sender_id
        self.gateway_url = gateway_url

    async def send_sms(self, phone_number: str, message: str) -> SMSResult:
        if not self.gateway_url or not self.api_key:
            return SMSResult(
                success=False,
                is_demo=False,
                provider="generic_http",
                delivery_status="FAILED",
                phone_number=phone_number,
                message=message,
                error_message="SMS gateway credentials or URL unconfigured."
            )

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                payload = {
                    "apiKey": self.api_key,
                    "sender": self.sender_id,
                    "phone": phone_number,
                    "message": message,
                }
                res = await client.post(self.gateway_url, json=payload)
                if res.status_code in (200, 201, 202):
                    data = res.json() if res.headers.get("content-type", "").startswith("application/json") else {}
                    msg_id = data.get("message_id") or data.get("id") or "REAL-SMS-SENT"
                    return SMSResult(
                        success=True,
                        is_demo=False,
                        provider="generic_http",
                        delivery_status="SENT",
                        phone_number=phone_number,
                        message=message,
                        provider_message_id=str(msg_id)
                    )
                else:
                    return SMSResult(
                        success=False,
                        is_demo=False,
                        provider="generic_http",
                        delivery_status="FAILED",
                        phone_number=phone_number,
                        message=message,
                        error_message=f"HTTP Error {res.status_code}: {res.text[:120]}"
                    )
        except Exception as e:
            logger.warning(f"Failed to dispatch real SMS to {phone_number}: {e}")
            return SMSResult(
                success=False,
                is_demo=False,
                provider="generic_http",
                delivery_status="FAILED",
                phone_number=phone_number,
                message=message,
                error_message=str(e)
            )

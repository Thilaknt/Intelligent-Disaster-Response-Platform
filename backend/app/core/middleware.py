import time
import logging
from typing import Dict, Tuple
from fastapi import Request, Response, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

logger = logging.getLogger(__name__)

# Lightweight in-memory rate limiter per IP for abuse-sensitive routes
RATE_LIMIT_WIN_SEC = 60
MAX_REQUESTS_PER_WIN = 60

# IP -> list of timestamps
_rate_limit_store: Dict[str, list] = {}

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

class LightweightRateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Rate limit only sensitive write/auth endpoints
        sensitive_paths = ["/api/auth/login", "/api/incidents", "/api/alerts"]
        if request.method == "POST" and any(request.url.path.startswith(p) for p in sensitive_paths):
            client_ip = request.client.host if request.client else "127.0.0.1"
            now = time.time()
            
            # Clean old entries
            timestamps = [t for t in _rate_limit_store.get(client_ip, []) if now - t < RATE_LIMIT_WIN_SEC]
            if len(timestamps) >= MAX_REQUESTS_PER_WIN:
                logger.warning(f"Rate limit exceeded for IP '{client_ip}' on path '{request.url.path}'")
                return JSONResponse(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    content={"detail": "Rate limit exceeded. Please wait a minute before sending more emergency reports or auth requests."}
                )
            
            timestamps.append(now)
            _rate_limit_store[client_ip] = timestamps

        return await call_next(request)

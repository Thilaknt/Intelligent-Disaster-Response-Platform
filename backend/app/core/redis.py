import redis
from app.core.config import settings

def check_redis_connection() -> bool:
    try:
        r = redis.from_url(settings.REDIS_URL, socket_connect_timeout=1)
        return r.ping()
    except Exception:
        return False

"""Session memory in Redis. A session is created once with a fixed
tenant_id (e.g. at the point a guest starts a chat from a specific
hotel's page) -- the tenant_id is never re-derived from the user's text,
which is what makes tenant isolation enforceable rather than merely
requested of the model.
"""
import json

import redis.asyncio as redis

from .config import settings

_client: redis.Redis | None = None

SESSION_TTL_SECONDS = 60 * 60 * 6  # 6h


def _redis() -> redis.Redis:
    global _client
    if _client is None:
        _client = redis.from_url(settings.redis_url, decode_responses=True)
    return _client


async def create_session(session_id: str, tenant_id: str) -> None:
    r = _redis()
    await r.set(f"session:{session_id}:tenant", tenant_id, ex=SESSION_TTL_SECONDS)
    await r.delete(f"session:{session_id}:history")


async def get_tenant(session_id: str) -> str | None:
    return await _redis().get(f"session:{session_id}:tenant")


async def append_message(session_id: str, role: str, content: str) -> None:
    r = _redis()
    key = f"session:{session_id}:history"
    await r.rpush(key, json.dumps({"role": role, "content": content}))
    await r.expire(key, SESSION_TTL_SECONDS)


async def get_history(session_id: str) -> list[dict]:
    raw = await _redis().lrange(f"session:{session_id}:history", 0, -1)
    return [json.loads(item) for item in raw]

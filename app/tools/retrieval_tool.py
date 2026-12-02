"""Vector search over the knowledge base. tenant_id is a hard SQL filter,
never a prompt instruction -- this is the actual isolation boundary the
cross-tenant-leak eval cases exercise.
"""
from ..db import get_pool
from ..embeddings import embed


async def search_kb(tenant_id: str, query: str, k: int = 3) -> list[dict]:
    pool = await get_pool()
    vec = embed(query)
    rows = await pool.fetch(
        """
        SELECT title, content, embedding <=> $2 AS distance
        FROM documents
        WHERE tenant_id = $1
        ORDER BY embedding <=> $2
        LIMIT $3
        """,
        tenant_id, vec, k,
    )
    return [{"title": r["title"], "content": r["content"], "distance": float(r["distance"])} for r in rows]

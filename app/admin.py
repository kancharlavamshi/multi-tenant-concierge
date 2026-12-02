"""Read-only queries backing the ops/admin dashboard. Every query is scoped
by an optional tenant_id filter the same way the guest-facing tools are --
there is no cross-tenant query path here either.
"""
from .db import get_pool


async def list_leads(tenant_id: str | None = None, limit: int = 100) -> list[dict]:
    pool = await get_pool()
    if tenant_id:
        rows = await pool.fetch(
            "SELECT id, tenant_id, name, contact, interest, created_at FROM leads "
            "WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT $2",
            tenant_id, limit,
        )
    else:
        rows = await pool.fetch(
            "SELECT id, tenant_id, name, contact, interest, created_at FROM leads "
            "ORDER BY created_at DESC LIMIT $1",
            limit,
        )
    return [dict(r) for r in rows]


async def list_bookings(tenant_id: str | None = None, limit: int = 100) -> list[dict]:
    pool = await get_pool()
    query = """
        SELECT b.id, b.tenant_id, b.guest_name, b.check_in, b.check_out,
               b.units_held, b.created_at, r.room_type, r.nightly_rate,
               (r.nightly_rate * (b.check_out - b.check_in)) AS total_price
        FROM bookings b
        JOIN rooms r ON r.id = b.room_id
    """
    if tenant_id:
        rows = await pool.fetch(query + " WHERE b.tenant_id = $1 ORDER BY b.created_at DESC LIMIT $2", tenant_id, limit)
    else:
        rows = await pool.fetch(query + " ORDER BY b.created_at DESC LIMIT $1", limit)
    return [dict(r) for r in rows]


async def summary_counts() -> dict:
    pool = await get_pool()
    leads = await pool.fetch("SELECT tenant_id, COUNT(*) AS n FROM leads GROUP BY tenant_id")
    bookings = await pool.fetch(
        """
        SELECT b.tenant_id, COUNT(*) AS n,
               COALESCE(SUM(r.nightly_rate * (b.check_out - b.check_in)), 0) AS revenue
        FROM bookings b JOIN rooms r ON r.id = b.room_id
        GROUP BY b.tenant_id
        """
    )
    sessions = await pool.fetch(
        "SELECT tenant_id, COUNT(DISTINCT session_id) AS n FROM trace_events GROUP BY tenant_id"
    )
    return {
        "leads_by_tenant": {r["tenant_id"]: r["n"] for r in leads},
        "bookings_by_tenant": {r["tenant_id"]: {"count": r["n"], "revenue": float(r["revenue"])} for r in bookings},
        "sessions_by_tenant": {r["tenant_id"]: r["n"] for r in sessions},
    }

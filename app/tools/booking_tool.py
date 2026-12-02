"""Fake inventory/booking operations, scoped per tenant_id the same way
retrieval_tool is -- every query filters on the session's bound tenant,
never on anything parsed from free text.
"""
import datetime as dt

from ..db import get_pool


async def list_room_types(tenant_id: str) -> list[dict]:
    pool = await get_pool()
    rows = await pool.fetch(
        "SELECT id, room_type, nightly_rate, total_units FROM rooms WHERE tenant_id = $1",
        tenant_id,
    )
    return [dict(r) for r in rows]


async def check_availability(tenant_id: str, room_type: str, check_in: str, check_out: str) -> dict:
    pool = await get_pool()
    check_in_d = dt.date.fromisoformat(check_in)
    check_out_d = dt.date.fromisoformat(check_out)

    room = await pool.fetchrow(
        "SELECT id, nightly_rate, total_units FROM rooms WHERE tenant_id = $1 AND room_type ILIKE $2",
        tenant_id, room_type,
    )
    if room is None:
        return {"available": False, "reason": f"no room type matching '{room_type}' at this hotel"}

    held = await pool.fetchval(
        """
        SELECT COALESCE(SUM(units_held), 0) FROM bookings
        WHERE tenant_id = $1 AND room_id = $2
          AND check_in < $4 AND check_out > $3
        """,
        tenant_id, room["id"], check_in_d, check_out_d,
    )
    free = room["total_units"] - held
    nights = (check_out_d - check_in_d).days
    return {
        "available": free > 0,
        "units_free": int(free),
        "nightly_rate": float(room["nightly_rate"]),
        "nights": nights,
        "total_price": float(room["nightly_rate"]) * nights if nights > 0 else None,
    }


async def create_hold(tenant_id: str, room_type: str, guest_name: str, check_in: str, check_out: str) -> dict:
    pool = await get_pool()
    room = await pool.fetchrow(
        "SELECT id FROM rooms WHERE tenant_id = $1 AND room_type ILIKE $2", tenant_id, room_type
    )
    if room is None:
        return {"ok": False, "reason": f"no room type matching '{room_type}' at this hotel"}

    booking_id = await pool.fetchval(
        """
        INSERT INTO bookings (tenant_id, room_id, guest_name, check_in, check_out, units_held)
        VALUES ($1, $2, $3, $4, $5, 1) RETURNING id
        """,
        tenant_id, room["id"], guest_name, dt.date.fromisoformat(check_in), dt.date.fromisoformat(check_out),
    )
    return {"ok": True, "booking_id": booking_id}


async def capture_lead(tenant_id: str, name: str | None, contact: str | None, interest: str | None) -> dict:
    pool = await get_pool()
    lead_id = await pool.fetchval(
        "INSERT INTO leads (tenant_id, name, contact, interest) VALUES ($1, $2, $3, $4) RETURNING id",
        tenant_id, name, contact, interest,
    )
    return {"ok": True, "lead_id": lead_id}

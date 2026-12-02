"""Records one row per graph-node execution, for the trace viewer and for
eval grading (e.g. "did the retrieval node's SQL ever touch the other
tenant's rows"). Written by graph/runtime.py after every node call.
"""
import json
import time
from contextlib import contextmanager

from .db import get_pool


@contextmanager
def timed():
    start = time.perf_counter()
    box: dict[str, int] = {}
    yield box
    box["latency_ms"] = int((time.perf_counter() - start) * 1000)


async def record_event(
    session_id: str, tenant_id: str, node: str, input_: dict, output: dict, latency_ms: int
) -> None:
    pool = await get_pool()
    await pool.execute(
        "INSERT INTO trace_events (session_id, tenant_id, node, input, output, latency_ms) "
        "VALUES ($1, $2, $3, $4, $5, $6)",
        session_id, tenant_id, node, json.dumps(input_), json.dumps(output), latency_ms,
    )


async def trace_for_session(session_id: str) -> list[dict]:
    pool = await get_pool()
    rows = await pool.fetch(
        "SELECT node, input, output, latency_ms, created_at FROM trace_events "
        "WHERE session_id = $1 ORDER BY created_at ASC",
        session_id,
    )
    return [dict(r) for r in rows]


async def recent_sessions(limit: int = 50) -> list[dict]:
    pool = await get_pool()
    rows = await pool.fetch(
        """
        SELECT session_id, tenant_id, MIN(created_at) AS started_at,
               MAX(created_at) AS last_at, COUNT(*) AS steps
        FROM trace_events
        GROUP BY session_id, tenant_id
        ORDER BY MAX(created_at) DESC
        LIMIT $1
        """,
        limit,
    )
    return [dict(r) for r in rows]


async def route_counts(since_hours: int = 24 * 7) -> list[dict]:
    """Supervisor node outputs only -- one row per turn, keyed by the route
    it actually took (including the boundary/leak route)."""
    pool = await get_pool()
    rows = await pool.fetch(
        """
        SELECT output->>'route' AS route, tenant_id, COUNT(*) AS n
        FROM trace_events
        WHERE node = 'supervisor' AND created_at > now() - ($1 || ' hours')::interval
        GROUP BY route, tenant_id
        ORDER BY n DESC
        """,
        str(since_hours),
    )
    return [dict(r) for r in rows]


async def latency_by_node(since_hours: int = 24 * 7) -> list[dict]:
    pool = await get_pool()
    rows = await pool.fetch(
        """
        SELECT node, COUNT(*) AS n, AVG(latency_ms)::int AS avg_ms,
               MAX(latency_ms) AS max_ms
        FROM trace_events
        WHERE created_at > now() - ($1 || ' hours')::interval
        GROUP BY node
        ORDER BY avg_ms DESC
        """,
        str(since_hours),
    )
    return [dict(r) for r in rows]


async def activity_timeseries(since_hours: int = 24 * 7) -> list[dict]:
    """One row per hour bucket with total steps and distinct sessions, for
    a sparkline/area chart of traffic over time."""
    pool = await get_pool()
    rows = await pool.fetch(
        """
        SELECT date_trunc('hour', created_at) AS bucket,
               COUNT(*) AS steps,
               COUNT(DISTINCT session_id) AS sessions
        FROM trace_events
        WHERE created_at > now() - ($1 || ' hours')::interval
        GROUP BY bucket
        ORDER BY bucket ASC
        """,
        str(since_hours),
    )
    return [dict(r) for r in rows]


async def recent_leak_attempts(limit: int = 25) -> list[dict]:
    """Every supervisor turn that was forced to the boundary route -- the
    deterministic cross-tenant-name check firing, not the LLM classifier."""
    pool = await get_pool()
    rows = await pool.fetch(
        """
        SELECT session_id, tenant_id, input->>'user_message' AS message, created_at
        FROM trace_events
        WHERE node = 'supervisor' AND output->>'route' = 'boundary'
        ORDER BY created_at DESC
        LIMIT $1
        """,
        limit,
    )
    return [dict(r) for r in rows]

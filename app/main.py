import uuid

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from . import admin, tenants, trace
from .db import close_pool, get_pool
from .runtime import run_turn

app = FastAPI(title="Multi-tenant Concierge (demo)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup() -> None:
    await get_pool()


@app.on_event("shutdown")
async def shutdown() -> None:
    await close_pool()


class ChatRequest(BaseModel):
    tenant_id: str
    message: str
    session_id: str | None = None


class ChatResponse(BaseModel):
    ok: bool
    session_id: str
    reply: str | None = None
    route: str | None = None
    reason: str | None = None
    tool_result: dict | None = None


@app.get("/healthz")
async def healthz() -> dict:
    return {"status": "ok"}


@app.get("/api/tenants")
async def list_tenants() -> dict:
    return {"tenants": [{"id": tid, **info} for tid, info in tenants.TENANTS.items()]}


@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest) -> ChatResponse:
    session_id = req.session_id or str(uuid.uuid4())
    result = await run_turn(session_id, req.tenant_id, req.message)
    return ChatResponse(session_id=session_id, **result)


@app.get("/api/traces")
async def traces() -> dict:
    return {"sessions": await trace.recent_sessions()}


@app.get("/api/traces/{session_id}")
async def trace_detail(session_id: str) -> dict:
    return {"events": await trace.trace_for_session(session_id)}


@app.get("/api/admin/leads")
async def admin_leads(tenant_id: str | None = None) -> dict:
    return {"leads": await admin.list_leads(tenant_id)}


@app.get("/api/admin/bookings")
async def admin_bookings(tenant_id: str | None = None) -> dict:
    return {"bookings": await admin.list_bookings(tenant_id)}


@app.get("/api/admin/stats")
async def admin_stats(since_hours: int = 168) -> dict:
    return {
        "routes": await trace.route_counts(since_hours),
        "latency_by_node": await trace.latency_by_node(since_hours),
        "activity": await trace.activity_timeseries(since_hours),
        "leak_attempts": await trace.recent_leak_attempts(),
        "summary": await admin.summary_counts(),
    }

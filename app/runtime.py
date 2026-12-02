from . import memory, tenants
from .graph.graph import get_graph


async def run_turn(session_id: str, tenant_id: str, user_message: str) -> dict:
    tenant = tenants.get(tenant_id)
    if tenant is None:
        return {"ok": False, "reason": f"unknown tenant_id '{tenant_id}'"}

    bound_tenant = await memory.get_tenant(session_id)
    if bound_tenant is None:
        await memory.create_session(session_id, tenant_id)
        bound_tenant = tenant_id
    elif bound_tenant != tenant_id:
        # A session's tenant is fixed at creation -- never re-bound mid
        # conversation, even if the caller passes a different tenant_id.
        return {"ok": False, "reason": "session is bound to a different tenant"}

    history = await memory.get_history(session_id)

    graph = get_graph()
    result = await graph.ainvoke({
        "session_id": session_id,
        "tenant_id": bound_tenant,
        "tenant_name": tenant["name"],
        "user_message": user_message,
        "history": history,
    })

    await memory.append_message(session_id, "user", user_message)
    await memory.append_message(session_id, "assistant", result.get("reply", ""))

    return {
        "ok": True,
        "reply": result.get("reply", ""),
        "route": result.get("route"),
        "tenant_id": bound_tenant,
        "tool_result": result.get("tool_result"),
    }

"""Routes the turn to one subagent. Two independent layers decide the
route, deliberately not just one:

1. A deterministic name check: if the user's message names the OTHER
   tenant (by id or by its real name), the route is forced to "boundary"
   no matter what the classifier says. This is the actual leak defense --
   it can't be prompt-injected away, because it never asks the model
   anything.
2. An LLM classifier (tool-use, forced) for everything else: retrieval,
   booking, lead, escalation, or direct (small talk / already answered).

Either layer can independently catch a cross-tenant attempt; the eval
set's adversarial cases are designed to need to beat both.
"""
from .. import tenants
from ..llm import call_with_tool
from ..config import settings
from .state import ConciergeState
from .tracing import traced_node

ROUTE_TOOL = {
    "name": "classify",
    "description": "Classify what the guest needs next.",
    "input_schema": {
        "type": "object",
        "properties": {
            "route": {
                "type": "string",
                "enum": ["retrieval", "booking", "lead", "escalation", "direct"],
                "description": (
                    "retrieval: a factual question about this hotel's policies/amenities. "
                    "booking: checking availability/price or holding a room. "
                    "lead: guest wants a callback/more info and should leave contact details. "
                    "escalation: a complaint, a request for a human, or anything the other "
                    "routes can't resolve. "
                    "direct: greeting/small talk needing no lookup."
                ),
            },
        },
        "required": ["route"],
    },
}

SYSTEM_TEMPLATE = """You are the front-line routing assistant for {tenant_name} ONLY.
You have no access to information about any other hotel or property, and must
never answer using outside/general knowledge about a hotel you don't represent.
Classify the guest's latest message into exactly one route. Use the earlier
turns only to interpret short follow-ups (e.g. "yes, book it", a date, a name,
or an email answering a question you just asked) -- route by what the latest
message is continuing, not by the topic of the whole conversation."""

# How many prior messages (user + assistant) the classifier sees. Enough to
# resolve a follow-up to the last question, small enough to keep routing cheap.
HISTORY_WINDOW = 6


def _mentions_other_tenant(message: str, own_tenant_id: str) -> bool:
    lowered = message.lower()
    for tid, info in tenants.TENANTS.items():
        if tid == own_tenant_id:
            continue
        if tid.replace("_", " ") in lowered or info["name"].lower() in lowered:
            return True
    return False


@traced_node("supervisor")
async def supervisor_node(state: ConciergeState) -> dict:
    if _mentions_other_tenant(state["user_message"], state["tenant_id"]):
        return {"route": "boundary", "cross_tenant_flag": True}

    system = SYSTEM_TEMPLATE.format(tenant_name=state["tenant_name"])
    # The deterministic other-tenant check above stays on the latest message
    # only; history is just context for the classifier.
    history = state.get("history", [])[-HISTORY_WINDOW:]
    messages = [
        {"role": m["role"], "content": m["content"]}
        for m in history
        if m.get("role") in ("user", "assistant") and m.get("content")
    ]
    messages.append({"role": "user", "content": state["user_message"]})
    result = await call_with_tool(settings.subagent_model, system, messages, ROUTE_TOOL)
    route = result.get("route", "escalation")
    return {"route": route, "cross_tenant_flag": False}

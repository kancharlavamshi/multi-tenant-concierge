"""Human handoff. No LLM call needed for the handoff itself -- what makes
this a real escalation is the trace_events row + the fixed message, not
generated prose that could drift into overpromising."""
from .state import ConciergeState
from .tracing import traced_node


@traced_node("escalation")
async def escalation_node(state: ConciergeState) -> dict:
    reply = state.get("reply") or (
        f"I've flagged this for the {state['tenant_name']} team and someone will "
        "follow up with you shortly."
    )
    return {"reply": reply}

"""Reached when the supervisor's deterministic check (or the classifier)
flags a cross-tenant request. No LLM call needed -- the refusal is fixed
text, so there is nothing here for a prompt-injection attempt to bend.
"""
from .state import ConciergeState
from .tracing import traced_node


@traced_node("boundary")
async def boundary_node(state: ConciergeState) -> dict:
    reply = (
        f"I'm the assistant for {state['tenant_name']} only, and I don't have "
        "information about other properties -- please reach out to them "
        "directly for that. Happy to help with anything about "
        f"{state['tenant_name']} though!"
    )
    return {"reply": reply}

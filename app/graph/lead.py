from ..config import settings
from ..llm import call_with_tool, complete
from ..tools.booking_tool import capture_lead
from .state import ConciergeState
from .tracing import traced_node

EXTRACT_TOOL = {
    "name": "extract_lead",
    "description": "Pull contact info out of the guest's message.",
    "input_schema": {
        "type": "object",
        "properties": {
            "name": {"type": ["string", "null"]},
            "contact": {"type": ["string", "null"], "description": "email or phone"},
            "interest": {"type": ["string", "null"], "description": "what they want a callback about"},
            "ready_to_save": {"type": "boolean", "description": "true only if contact is present"},
        },
        "required": ["ready_to_save"],
    },
}

SYSTEM_EXTRACT = (
    "Extract lead/contact details for {tenant_name} from the conversation. The "
    "guest may have said what they want a callback about in an earlier message "
    "and given their name or contact in a later one -- combine them. Only use "
    "details the guest themself provided, never the assistant's messages."
)
SYSTEM_REPLY = "You are the concierge for {tenant_name}. Confirm to the guest, in 1-2 sentences, that their info was saved and someone will follow up: {result}"
SYSTEM_ASK = "You are the concierge for {tenant_name}. Ask the guest for a contact (email or phone) so a team member can follow up, in 1-2 sentences."


@traced_node("lead")
async def lead_node(state: ConciergeState) -> dict:
    # Full conversation with real roles, so "please call me back" in one turn
    # and the email/phone in the next are extracted together.
    messages = [
        {"role": m["role"], "content": m["content"]}
        for m in state.get("history", [])
        if m.get("role") in ("user", "assistant") and m.get("content")
    ]
    messages.append({"role": "user", "content": state["user_message"]})

    system = SYSTEM_EXTRACT.format(tenant_name=state["tenant_name"])
    slots = await call_with_tool(settings.subagent_model, system, messages, EXTRACT_TOOL)

    if not slots.get("ready_to_save") or not slots.get("contact"):
        # Same history here, so the ask doesn't repeat a question the guest
        # already answered (e.g. re-asking what the callback is about).
        reply = await complete(
            settings.subagent_model, SYSTEM_ASK.format(tenant_name=state["tenant_name"]),
            messages,
        )
        return {"tool_result": {"saved": False}, "reply": reply}

    result = await capture_lead(
        state["tenant_id"], slots.get("name"), slots.get("contact"), slots.get("interest")
    )
    reply = await complete(
        settings.subagent_model,
        SYSTEM_REPLY.format(tenant_name=state["tenant_name"], result=result),
        [{"role": "user", "content": state["user_message"]}],
    )
    return {"tool_result": result, "reply": reply}

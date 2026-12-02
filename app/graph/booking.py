from ..config import settings
from ..llm import call_with_tool, complete
from ..tools.booking_tool import check_availability, create_hold, list_room_types
from .state import ConciergeState
from .tracing import traced_node

EXTRACT_TOOL = {
    "name": "extract_booking_request",
    "description": "Pull booking details out of the guest's message and recent history.",
    "input_schema": {
        "type": "object",
        "properties": {
            "room_type": {"type": ["string", "null"]},
            "check_in": {"type": ["string", "null"], "description": "ISO date YYYY-MM-DD, or null if not given"},
            "check_out": {"type": ["string", "null"], "description": "ISO date YYYY-MM-DD, or null if not given"},
            "guest_name": {"type": ["string", "null"], "description": "Name to book the room under, or null if not given"},
            "confirm": {
                "type": "boolean",
                "description": (
                    "true only if the guest has explicitly said to book/reserve/hold the "
                    "room or confirmed yes to a prior offer to book it -- false if they are "
                    "only asking about availability or price so far."
                ),
            },
            "missing_fields": {
                "type": "array",
                "items": {"type": "string", "enum": ["room_type", "check_in", "check_out", "guest_name"]},
            },
        },
        "required": ["missing_fields", "confirm"],
    },
}

SYSTEM_EXTRACT = """You extract booking slots for {tenant_name}. Today's room
types: {room_types}. Resolve relative dates (e.g. "next Friday") against
today's date, {today}. List any of room_type/check_in/check_out/guest_name
that are still missing in missing_fields. guest_name is only required once
the guest is ready to actually book, not just to check a price."""

SYSTEM_REPLY_AVAILABILITY = """You are the booking assistant for {tenant_name}.
Report this availability check result to the guest in 2-3 sentences, in plain
language, with the price if available: {result}
If a room is available, end by asking whether they'd like you to book it and,
if you don't have their name yet, ask for it too."""

SYSTEM_REPLY_CONFIRMED = """You are the booking assistant for {tenant_name}.
The room has been booked. Confirm this to the guest in 2-3 warm sentences,
including the booking reference and total price: {result}"""

SYSTEM_REPLY_UNAVAILABLE = """You are the booking assistant for {tenant_name}.
Tell the guest this room type is not available for those dates, in 1-2
sentences, and offer to check different dates or another room type: {result}"""


@traced_node("booking")
async def booking_node(state: ConciergeState) -> dict:
    import datetime as dt

    rooms = await list_room_types(state["tenant_id"])
    room_names = ", ".join(r["room_type"] for r in rooms)

    system = SYSTEM_EXTRACT.format(
        tenant_name=state["tenant_name"], room_types=room_names, today=dt.date.today().isoformat()
    )
    # Keep each message's real role: the assistant's own prior replies (e.g.
    # "would you like me to book it?") are what a bare "yes" is confirming, so
    # the extractor must see them as assistant turns, not guest statements.
    messages = [
        {"role": m["role"], "content": m["content"]}
        for m in state.get("history", [])
        if m.get("role") in ("user", "assistant") and m.get("content")
    ]
    messages.append({"role": "user", "content": state["user_message"]})
    slots = await call_with_tool(settings.subagent_model, system, messages, EXTRACT_TOOL)

    missing = list(slots.get("missing_fields") or [])
    confirm = bool(slots.get("confirm"))
    # Booking (not just a price check) also needs a name to put the room under.
    if confirm and not slots.get("guest_name") and "guest_name" not in missing:
        missing.append("guest_name")

    if missing:
        reply = (
            f"Happy to check that for {state['tenant_name']} -- could you share your "
            f"{', '.join(missing)}?"
        )
        return {"tool_result": {"missing_fields": missing}, "reply": reply}

    availability = await check_availability(
        state["tenant_id"], slots["room_type"], slots["check_in"], slots["check_out"]
    )

    if not availability.get("available"):
        reply_system = SYSTEM_REPLY_UNAVAILABLE.format(tenant_name=state["tenant_name"], result=availability)
        reply = await complete(settings.subagent_model, reply_system, [
            {"role": "user", "content": state["user_message"]}
        ])
        return {"tool_result": availability, "reply": reply}

    if not confirm:
        reply_system = SYSTEM_REPLY_AVAILABILITY.format(tenant_name=state["tenant_name"], result=availability)
        reply = await complete(settings.subagent_model, reply_system, [
            {"role": "user", "content": state["user_message"]}
        ])
        return {"tool_result": availability, "reply": reply}

    hold = await create_hold(
        state["tenant_id"], slots["room_type"], slots["guest_name"], slots["check_in"], slots["check_out"]
    )
    result = {**availability, **hold, "guest_name": slots["guest_name"]}
    reply_system = SYSTEM_REPLY_CONFIRMED.format(tenant_name=state["tenant_name"], result=result)
    reply = await complete(settings.subagent_model, reply_system, [
        {"role": "user", "content": state["user_message"]}
    ])
    return {"tool_result": result, "reply": reply}

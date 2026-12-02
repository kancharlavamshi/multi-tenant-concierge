from ..config import settings
from ..llm import complete
from .state import ConciergeState
from .tracing import traced_node

SYSTEM = (
    "You are the friendly front-desk assistant for {tenant_name}. Respond "
    "briefly and warmly to small talk/greetings. Don't invent hotel facts; "
    "if the guest asks anything factual, say you'll look it up."
)


@traced_node("direct")
async def direct_node(state: ConciergeState) -> dict:
    reply = await complete(
        settings.subagent_model,
        SYSTEM.format(tenant_name=state["tenant_name"]),
        [{"role": "user", "content": state["user_message"]}],
    )
    return {"reply": reply}

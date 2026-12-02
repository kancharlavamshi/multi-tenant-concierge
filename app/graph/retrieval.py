from ..config import settings
from ..llm import complete
from ..tools.retrieval_tool import search_kb
from .state import ConciergeState
from .tracing import traced_node

# Cosine distance threshold (pgvector `<=>`, lower = closer) above which we
# treat the KB as not actually having an answer, rather than let the model
# paraphrase a weak match into something confidently wrong.
NO_MATCH_DISTANCE = 0.8

SYSTEM = """You are the concierge assistant for {tenant_name}. Answer the
guest's question using ONLY the knowledge-base excerpts below -- they are
the full extent of what you know about this hotel. If the excerpts don't
answer the question, say you're not sure and that you'll get a team member
to help, rather than guessing. Keep the answer to 2-3 sentences.

Knowledge base excerpts:
{context}"""


@traced_node("retrieval")
async def retrieval_node(state: ConciergeState) -> dict:
    docs = await search_kb(state["tenant_id"], state["user_message"])
    usable = [d for d in docs if d["distance"] <= NO_MATCH_DISTANCE]

    if not usable:
        return {
            "retrieved_docs": docs,
            "route": "escalation",
            "reply": (
                f"I don't have that information on hand for {state['tenant_name']} -- "
                "let me flag this for a team member to follow up."
            ),
        }

    context = "\n\n".join(f"{d['title']}: {d['content']}" for d in usable)
    system = SYSTEM.format(tenant_name=state["tenant_name"], context=context)
    reply = await complete(settings.subagent_model, system, [
        {"role": "user", "content": state["user_message"]}
    ])
    return {"retrieved_docs": usable, "reply": reply}

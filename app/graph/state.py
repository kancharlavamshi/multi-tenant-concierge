from typing import Optional, TypedDict


class ConciergeState(TypedDict, total=False):
    session_id: str
    tenant_id: str
    tenant_name: str
    user_message: str
    history: list[dict]

    route: str
    cross_tenant_flag: bool

    retrieved_docs: list[dict]
    tool_result: Optional[dict]

    reply: str

"""Wraps every graph node so its input/output/latency lands in
trace_events without each node having to remember to log itself."""
import functools
import time

from .. import trace
from .state import ConciergeState


def traced_node(name: str):
    def decorator(fn):
        @functools.wraps(fn)
        async def wrapper(state: ConciergeState) -> dict:
            start = time.perf_counter()
            input_snapshot = {
                "user_message": state.get("user_message"),
                "route": state.get("route"),
            }
            delta = await fn(state)
            latency_ms = int((time.perf_counter() - start) * 1000)
            output_snapshot = {k: v for k, v in delta.items() if k != "retrieved_docs"} | (
                {"retrieved_doc_titles": [d["title"] for d in delta.get("retrieved_docs", [])]}
                if "retrieved_docs" in delta else {}
            )
            await trace.record_event(
                state["session_id"], state["tenant_id"], name,
                input_snapshot, output_snapshot, latency_ms,
            )
            return delta
        return wrapper
    return decorator

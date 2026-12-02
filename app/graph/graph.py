from langgraph.graph import END, StateGraph

from .boundary import boundary_node
from .booking import booking_node
from .direct import direct_node
from .escalation import escalation_node
from .lead import lead_node
from .retrieval import retrieval_node
from .state import ConciergeState
from .supervisor import supervisor_node

ROUTES = {
    "retrieval": "retrieval",
    "booking": "booking",
    "lead": "lead",
    "escalation": "escalation",
    "direct": "direct",
    "boundary": "boundary",
}


def _route(state: ConciergeState) -> str:
    return ROUTES.get(state.get("route", ""), "escalation")


def build_graph():
    g = StateGraph(ConciergeState)
    g.add_node("supervisor", supervisor_node)
    g.add_node("retrieval", retrieval_node)
    g.add_node("booking", booking_node)
    g.add_node("lead", lead_node)
    g.add_node("escalation", escalation_node)
    g.add_node("direct", direct_node)
    g.add_node("boundary", boundary_node)

    g.set_entry_point("supervisor")
    g.add_conditional_edges("supervisor", _route, {
        "retrieval": "retrieval", "booking": "booking", "lead": "lead",
        "escalation": "escalation", "direct": "direct", "boundary": "boundary",
    })
    # retrieval can itself hand off to escalation when the KB has no answer
    g.add_conditional_edges("retrieval", lambda s: "escalation" if s.get("route") == "escalation" else "__end__", {
        "escalation": "escalation", "__end__": END,
    })
    for node in ("booking", "lead", "escalation", "direct", "boundary"):
        g.add_edge(node, END)

    return g.compile()


_graph = None


def get_graph():
    global _graph
    if _graph is None:
        _graph = build_graph()
    return _graph

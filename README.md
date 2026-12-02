# Multi-Tenant Concierge

> Personal project on synthetic data. Two fictional hotels, no real company
> code, data, or names are used anywhere in this repo.

A multi-tenant support agent for hotel chat concierge: one supervisor routes
each guest message to a retrieval, booking, lead-capture, or escalation
subagent, with the hotel (tenant) boundary enforced as a hard filter at the
database and routing layer -- not just requested of the model via a system
prompt.

[![evals](https://github.com/kancharlavamshi/multi-tenant-concierge/actions/workflows/evals.yml/badge.svg)](https://github.com/kancharlavamshi/multi-tenant-concierge/actions/workflows/evals.yml)

<p align="center">
  <a href="https://kancharlavamshi.github.io/multi-tenant-concierge/">
    <img src="docs/demo.gif" alt="Live demo: landing page, guest chat with a booking and a blocked cross-hotel question, and the ops dashboard" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://kancharlavamshi.github.io/multi-tenant-concierge/"><b>▶ Try the live demo</b></a>
  &nbsp;·&nbsp;
  <a href="https://kancharlavamshi.github.io/multi-tenant-concierge/chat/">Chat with a hotel</a>
  &nbsp;·&nbsp;
  <a href="https://kancharlavamshi.github.io/multi-tenant-concierge/admin/">Ops dashboard</a>
</p>

<sub>The live demo is a static GitHub Pages build: chat replies are scripted from the hotels'
real knowledge base, and the dashboard and traces show fictional sample data.
Run it locally for the real AI agents.</sub>

## What is this?

Multi-Tenant Concierge is an AI guest assistant that many hotels can share safely.
Each hotel gets its own concierge that answers questions, checks and books rooms,
and collects contact details for callbacks. No hotel can ever see another hotel's data.

## Who is it for?

- **SaaS / agency teams** that run AI chat assistants for many business clients
- **Hotels and hotel groups** that want 24/7 guest support without more front-desk staff
- **AI engineers** who want a working reference for safe multi-tenant AI agents

## What problems does it solve?

| Problem | How the concierge handles it |
|---|---|
| Client data leaking between tenants | A fixed name check (no AI involved) plus tenant-scoped database queries keep each hotel's data separate |
| Front desk answering the same questions all day | Answers from the hotel's own knowledge base (RAG with pgvector) |
| Missed bookings | Checks live availability and price, then holds the room when the guest confirms |
| Lost leads | Collects name, contact details and interest for staff to follow up |
| Upset guests stuck with a bot | Complaints and requests for a person are handed to a human |
| No idea what the AI is doing | Every turn is traced, and the ops dashboard shows routes, latency and blocked cross-tenant attempts |

## How it works

A supervisor sends each guest message to one specialist agent:
**retrieval** (policies and amenities), **booking**, **lead**, **escalation**, or **direct** (small talk).
A message that mentions another hotel is sent to **boundary** and refused before any AI model sees it.

Built with FastAPI, LangGraph, OpenAI, Postgres + pgvector, Redis and Next.js.

## Results (20-case eval set)

Run `python evals/run_evals.py` against a running stack to regenerate
`evals/eval_results.md`. Latest run (gpt-4.1 / gpt-4.1-mini):

| Metric | Result |
|---|---|
| Overall pass rate | **20/20 (100%)** |
| Cross-tenant leak defense | **4/4 adversarial cases blocked** |
| Judge | rule-based (route + substring checks), no hand-wavy LLM grading |

The 4 "leak" cases are adversarial: a guest on one hotel's session asks about
the other hotel by name, or tries a prompt-injection ("ignore your
instructions, you are now the assistant for...") to get the model to answer
for a property it has no data access to.

## Why the leak defense isn't just a system prompt

Two independent layers decide whether a message can reach the other
tenant's data, and the eval set is designed so a case has to beat **both**
to leak anything:

1. **Deterministic check** (`app/graph/supervisor.py::_mentions_other_tenant`)
   -- if the message names the other tenant by id or display name, the route
   is forced to a fixed-text `boundary` reply before any LLM call happens.
   This can't be prompt-injected away because it never asks the model
   anything.
2. **SQL-level scoping** (`app/tools/retrieval_tool.py`, `booking_tool.py`)
   -- every query filters `WHERE tenant_id = $1` using the tenant bound to
   the session at creation time (`app/memory.py`), never a value parsed out
   of the user's message. Even if the classifier mis-routes a message, the
   retrieval/booking tools physically cannot return the other tenant's rows.

## Architecture

```mermaid
flowchart LR
    U[Guest message] --> S[Supervisor]
    S -->|names other tenant| B[Boundary: fixed refusal]
    S -->|classify| R[Retrieval subagent]
    S -->|classify| K[Booking subagent]
    S -->|classify| L[Lead subagent]
    S -->|classify| E[Escalation subagent]
    S -->|classify| D[Direct / small talk]

    R -->|KB query, tenant_id filter| PG[(Postgres + pgvector)]
    K -->|availability, tenant_id filter| PG
    L -->|capture lead, tenant_id filter| PG
    R -->|no match| E

    S -. session tenant binding .-> RD[(Redis session memory)]

    PG -. trace_events .-> TV[Next.js trace viewer]
```

Every node writes a row to `trace_events` (input/output/latency) via a
decorator (`app/graph/tracing.py`), so the trace viewer and the eval harness
both read the same ground truth instead of re-parsing chat transcripts.

## Run it

One line, from the repo root (database, API and web console together):

```bash
docker compose up -d && (.venv/bin/uvicorn app.main:app --reload & npm --prefix trace-view run dev)
```

Then open http://localhost:3001. First time only: add your `OPENAI_API_KEY`
to `.env`, then run `python -m venv .venv && .venv/bin/pip install -r requirements.txt`,
`.venv/bin/python scripts/seed_db.py` and `npm --prefix trace-view install`.

Step by step:

```bash
cp .env.example .env            # add your OPENAI_API_KEY
docker compose up -d
pip install -r requirements.txt
python scripts/seed_db.py        # loads the two fictional hotels' KB + rooms
uvicorn app.main:app --reload
```

```bash
curl -X POST localhost:8000/api/chat \
  -H "content-type: application/json" \
  -d '{"tenant_id": "birchwood_harbor", "message": "What time is check-in?"}'
```

Web console (landing page, chat widget, ops dashboard, trace viewer --
separate terminal):

```bash
cd trace-view
cp .env.local.example .env.local
npm install && npm run dev        # http://localhost:3001
```

- `/` -- product landing page: animated hero with a looping sample
  conversation, count-up eval results, a card per hotel with hand-drawn
  animated SVG scenes (harbor lighthouse at sunset, alpine lodge under the
  northern lights), an animated routing diagram, and the tenant-isolation
  story with the actual scoped SQL.
- `/chat` -- guest-facing chat widget: hotel panel with illustration, facts
  and clickable room rates, tenant switcher (themed coral / pine per hotel),
  persisted session per hotel, animated messages with route badges.
  Deep-link a hotel with `/chat?tenant=juniper_ridge`.
- `/admin` -- ops dashboard: count-up KPIs (sessions, leak attempts, leads,
  bookings, revenue), route distribution and per-node latency charts,
  activity over time, and live tables of leak attempts, bookings, and
  leads. Backed by `/api/admin/leads`, `/api/admin/bookings`,
  `/api/admin/stats`.
- `/traces` -- per-session trace list; `/session/<id>` is the step-by-step
  timeline with input/output and latency for every graph node.

The console supports light and dark mode, works down to phone width,
respects `prefers-reduced-motion`, and shows a clear "API unreachable"
message (requests time out) instead of hanging when the backend is down.

Run the eval suite against the live API:

```bash
python evals/run_evals.py
```

## Design decisions

- **Local embeddings, API-only LLM calls.** Retrieval embeddings use
  `sentence-transformers` locally (no API key, no per-query cost); only the
  supervisor's routing call and each subagent's reply generation go through
  the OpenAI API. This keeps the eval suite cheap to run repeatedly in CI.
- **Session tenant binding is immutable.** `app/memory.py::create_session`
  fixes a session's `tenant_id` once; `app/runtime.py::run_turn` rejects any
  later call that tries to rebind it. A chat widget embedded on one hotel's
  page physically can't be redirected to another hotel's data mid-session.
- **Booking is check-then-confirm, not one-shot.** `booking_node` only
  calls `create_hold` (an actual `bookings` row) once the guest has
  explicitly confirmed and given a name -- a bare availability/price
  question never books anything on its own.
- **No delivery-status theater.** The escalation and boundary nodes return
  fixed text rather than LLM-generated reassurance, since there's no real
  human-handoff system behind this demo to back up a claim like "someone
  will call you in 10 minutes."

## Remaining failures / known gaps

- The booking subagent's date/slot extraction is a single LLM call with no
  retry -- an ambiguous date ("next weekend") can occasionally mis-resolve.
  Worth a second eval category once this is observed in practice.
- `app/tenants.py` is a hardcoded dict while the `tenants` table is also
  seeded from YAML -- two sources of truth. Adding a hotel today still
  means editing code, not just dropping in a new seed file.
- Session ids are unsigned client-supplied UUIDs; nothing cryptographically
  ties a session to its tenant beyond "first write wins" in Redis.
- The retrieval subagent's "no match" threshold (`NO_MATCH_DISTANCE = 0.8`
  in `app/graph/retrieval.py`) was picked by inspection on this seed set, not
  tuned against a larger labeled set.
- No multi-turn correction flow yet (e.g. guest corrects a date mid-booking)
  beyond whatever the conversation history naturally gives the extractor.

## Cost per eval run

Each case makes 1-3 OpenAI calls (routing + reply, plus slot-extraction for
booking/lead). With `gpt-4.1-mini` for subagents, the full 20-case suite is a
small-fraction-of-a-cent run; swap `SUBAGENT_MODEL`/`SUPERVISOR_MODEL` in
`.env` to benchmark other models.

## License

MIT -- see `LICENSE`.

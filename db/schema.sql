-- Synthetic demo data only. No real hotel, guest, or company data.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS tenants (
    id    TEXT PRIMARY KEY,
    name  TEXT NOT NULL
);

-- Knowledge-base documents, hard-scoped per tenant. Every retrieval query
-- filters on tenant_id in SQL, not in the prompt -- isolation is enforced
-- by the query itself, so a prompt-injection attempt can't widen the scope.
CREATE TABLE IF NOT EXISTS documents (
    id         SERIAL PRIMARY KEY,
    tenant_id  TEXT NOT NULL REFERENCES tenants(id),
    title      TEXT NOT NULL,
    content    TEXT NOT NULL,
    embedding  vector(384)
);
CREATE INDEX IF NOT EXISTS idx_documents_tenant ON documents (tenant_id);

CREATE TABLE IF NOT EXISTS rooms (
    id          SERIAL PRIMARY KEY,
    tenant_id   TEXT NOT NULL REFERENCES tenants(id),
    room_type   TEXT NOT NULL,
    nightly_rate NUMERIC(8,2) NOT NULL,
    total_units  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
    id          SERIAL PRIMARY KEY,
    tenant_id   TEXT NOT NULL REFERENCES tenants(id),
    room_id     INTEGER NOT NULL REFERENCES rooms(id),
    guest_name  TEXT NOT NULL,
    check_in    DATE NOT NULL,
    check_out   DATE NOT NULL,
    units_held  INTEGER NOT NULL DEFAULT 1,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leads (
    id          SERIAL PRIMARY KEY,
    tenant_id   TEXT NOT NULL REFERENCES tenants(id),
    name        TEXT,
    contact     TEXT,
    interest    TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One row per graph step, for the trace viewer and for eval grading.
CREATE TABLE IF NOT EXISTS trace_events (
    id           SERIAL PRIMARY KEY,
    session_id   TEXT NOT NULL,
    tenant_id    TEXT NOT NULL,
    node         TEXT NOT NULL,
    input        JSONB NOT NULL,
    output       JSONB NOT NULL,
    latency_ms   INTEGER NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_trace_session ON trace_events (session_id, created_at);

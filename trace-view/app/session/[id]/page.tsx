import Link from "next/link";
import { DEMO, DEMO_SESSIONS, demoEvents } from "../../lib/demo";

// Static export (GitHub Pages) needs every session page listed up front.
export async function generateStaticParams() {
  return DEMO ? DEMO_SESSIONS.map((s) => ({ id: s.session_id })) : [];
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

type TraceEvent = {
  node: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  latency_ms: number;
  created_at: string;
};

const NODE_COLORS: Record<string, string> = {
  supervisor: "var(--accent)",
  retrieval:  "var(--cyan)",
  booking:    "var(--amber)",
  lead:       "var(--purple)",
  escalation: "var(--rose)",
  boundary:   "var(--orange)",
  direct:     "var(--slate)",
};

const TENANT_LABELS: Record<string, string> = {
  birchwood_harbor: "Birchwood Harbor Inn",
  juniper_ridge: "Juniper Ridge Lodge",
};

function tenantClass(id: string) {
  if (id.startsWith("birchwood")) return "birchwood";
  if (id.startsWith("juniper")) return "juniper";
  return "other";
}

function nodeClass(node: string) {
  for (const key of Object.keys(NODE_COLORS)) {
    if (node.toLowerCase().includes(key)) return key;
  }
  return "direct";
}

async function getEvents(sessionId: string): Promise<TraceEvent[]> {
  if (DEMO) return demoEvents(sessionId);
  const res = await fetch(`${API_BASE}/api/traces/${sessionId}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) return [];
  const data = await res.json();
  return data.events ?? [];
}

async function getSessionMeta(sessionId: string) {
  if (DEMO) return DEMO_SESSIONS.find((s) => s.session_id === sessionId) ?? null;
  const res = await fetch(`${API_BASE}/api/traces`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) return null;
  const data = await res.json();
  const sessions = data.sessions ?? [];
  return sessions.find((s: { session_id: string }) => s.session_id === sessionId) ?? null;
}

export default async function SessionPage(
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;
  const [events, meta] = await Promise.all([
    getEvents(id).catch(() => [] as TraceEvent[]),
    getSessionMeta(id).catch(() => null),
  ]);

  const totalLatency = events.reduce((a, e) => a + e.latency_ms, 0);
  const maxLatency = Math.max(...events.map((e) => e.latency_ms), 1);
  const tenantId = meta?.tenant_id ?? "";
  const cls = tenantClass(tenantId);
  const tenantLabel = TENANT_LABELS[tenantId] ?? tenantId;
  const nodeTypes = [...new Set(events.map((e) => nodeClass(e.node)))];

  return (
    <main className="page">
      <Link href="/traces" className="back">&larr; All traces</Link>

      <div className="detail-hdr">
        <div className={`avatar lg ${cls}`}>
          {cls === "birchwood" ? "B" : cls === "juniper" ? "J" : "?"}
        </div>
        <div className="detail-hdr-info">
          <div className="detail-hdr-title">
            {tenantLabel}
            <span className={`tenant-badge ${cls}`}>
              <span className="dot" />
              {tenantId}
            </span>
          </div>
          <div className="detail-hdr-id">{id}</div>
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="stat-val accent">{events.length}</div>
          <div className="stat-label">Steps</div>
        </div>
        <div className="stat">
          <div className="stat-val cyan">{totalLatency.toLocaleString()} ms</div>
          <div className="stat-label">Total Latency</div>
        </div>
        <div className="stat">
          <div className="stat-val green">
            {events.length > 0 ? Math.round(totalLatency / events.length) : 0} ms
          </div>
          <div className="stat-label">Avg / Step</div>
        </div>
        <div className="stat">
          <div className="stat-val amber">
            {events.length > 0 ? Math.max(...events.map((e) => e.latency_ms)) : 0} ms
          </div>
          <div className="stat-label">Slowest</div>
        </div>
      </div>

      {nodeTypes.length > 0 && (
        <div className="legend">
          {nodeTypes.map((n) => (
            <div key={n} className="legend-item">
              <span className="legend-dot" style={{ background: NODE_COLORS[n] ?? "var(--slate)" }} />
              {n}
            </div>
          ))}
        </div>
      )}

      <div className="timeline">
        {events.map((e, i) => {
          const nc = nodeClass(e.node);
          const pct = Math.max(10, Math.round((e.latency_ms / maxLatency) * 100));
          return (
            <div key={i} className={`tl-step node-${nc}`}>
              <div className="tl-dot"><div className="tl-dot-inner" /></div>
              <div className="tl-card">
                <div className="tl-head">
                  <span className="tl-index">{i + 1}</span>
                  <span className="tl-node">{e.node}</span>
                  <span className="tl-latency">
                    <span className="tl-latency-bar">
                      <span className="tl-latency-fill" style={{ width: `${pct}%` }} />
                    </span>
                    {e.latency_ms} ms
                  </span>
                </div>
                <details className="tl-details">
                  <summary>Input / Output</summary>
                  <div className="tl-json">
                    <div className="tl-json-group">
                      <div className="tl-json-label">Input</div>
                      <pre>{JSON.stringify(e.input, null, 2)}</pre>
                    </div>
                    <div className="tl-json-group">
                      <div className="tl-json-label">Output</div>
                      <pre>{JSON.stringify(e.output, null, 2)}</pre>
                    </div>
                  </div>
                </details>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}

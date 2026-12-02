import Link from "next/link";
import Icon from "../components/Icon";
import { TENANT_LABELS, tenantClass } from "../lib/tenants";
import { DEMO, DEMO_SESSIONS } from "../lib/demo";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export const metadata = { title: "Traces · Concierge" };

type SessionRow = {
  session_id: string;
  tenant_id: string;
  started_at: string;
  last_at: string;
  steps: number;
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

async function getSessions(): Promise<SessionRow[] | null> {
  if (DEMO) return DEMO_SESSIONS;
  try {
    const res = await fetch(`${API_BASE}/api/traces`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const data = await res.json();
    return data.sessions ?? [];
  } catch {
    return null;
  }
}

export default async function TracesPage() {
  const result = await getSessions();
  const sessions = result ?? [];
  const tenants = new Set(sessions.map((s) => s.tenant_id));
  const totalSteps = sessions.reduce((a, s) => a + s.steps, 0);

  return (
    <main className="page">
      <header className="page-hero">
        <span className="kicker">Observability</span>
        <h1 className="page-title">Agent traces</h1>
        <p className="page-sub">Every conversation, step by step: which node ran, what it saw, and how long it took.</p>
      </header>

      {sessions.length > 0 && (
        <div className="stats">
          <div className="stat">
            <span className="stat-ico accent"><Icon name="chat" size={18} /></span>
            <div>
              <div className="stat-val">{sessions.length}</div>
              <div className="stat-label">Sessions</div>
            </div>
          </div>
          <div className="stat">
            <span className="stat-ico cyan"><Icon name="layers" size={18} /></span>
            <div>
              <div className="stat-val">{tenants.size}</div>
              <div className="stat-label">Tenants</div>
            </div>
          </div>
          <div className="stat">
            <span className="stat-ico green"><Icon name="pulse" size={18} /></span>
            <div>
              <div className="stat-val">{totalSteps}</div>
              <div className="stat-label">Total steps</div>
            </div>
          </div>
        </div>
      )}

      {sessions.length === 0 && (
        <div className="empty">
          <span className="empty-ico"><Icon name={result === null ? "bell" : "eye"} size={26} /></span>
          {result === null ? (
            <p>Couldn&rsquo;t reach the concierge API at <code>{API_BASE}</code>. Is it running?</p>
          ) : (
            <p>No traces yet. Start a conversation and it will show up here.</p>
          )}
          <Link href="/chat" className="btn btn-primary">
            Open the chat <Icon name="arrow" size={15} />
          </Link>
        </div>
      )}

      <div className="session-list">
        {sessions.map((s, i) => {
          const cls = tenantClass(s.tenant_id);
          const initial = cls === "birchwood" ? "B" : cls === "juniper" ? "J" : "?";
          return (
            <Link
              key={s.session_id}
              href={`/session/${s.session_id}`}
              className="session-card fade-up"
              style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
            >
              <span className={`avatar ${cls}`}>{initial}</span>
              <div className="session-info">
                <div className="session-id">{s.session_id.slice(0, 12)}</div>
                <span className={`tenant-badge ${cls}`}>
                  <span className="dot" />
                  {TENANT_LABELS[s.tenant_id] ?? s.tenant_id}
                </span>
              </div>
              <div className="session-steps">{s.steps} step{s.steps === 1 ? "" : "s"}</div>
              <div className="session-time">{timeAgo(s.last_at)}</div>
              <Icon name="arrow" size={16} className="session-go" />
            </Link>
          );
        })}
      </div>
    </main>
  );
}

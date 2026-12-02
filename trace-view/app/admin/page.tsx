"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RouteChart, LatencyChart, ActivityChart } from "./Charts";
import Icon from "../components/Icon";
import { CountUp } from "../components/Motion";
import { TENANT_LABELS } from "../lib/tenants";
import { DEMO, DEMO_BOOKINGS, DEMO_LEADS, demoStats } from "../lib/demo";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

const RANGES = [
  { label: "24h", hours: 24 },
  { label: "7d", hours: 24 * 7 },
  { label: "30d", hours: 24 * 30 },
];

type Stats = {
  routes: { route: string; tenant_id: string; n: number }[];
  latency_by_node: { node: string; n: number; avg_ms: number; max_ms: number }[];
  activity: { bucket: string; steps: number; sessions: number }[];
  leak_attempts: { session_id: string; tenant_id: string; message: string; created_at: string }[];
  summary: {
    leads_by_tenant: Record<string, number>;
    bookings_by_tenant: Record<string, { count: number; revenue: number }>;
    sessions_by_tenant: Record<string, number>;
  };
};

type Lead = { id: number; tenant_id: string; name: string | null; contact: string | null; interest: string | null; created_at: string };
type Booking = {
  id: number; tenant_id: string; guest_name: string; check_in: string; check_out: string;
  room_type: string; nightly_rate: string; total_price: string; created_at: string;
};

function fmtTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  });
}

function sumValues(obj: Record<string, number>) {
  return Object.values(obj).reduce((a, b) => a + b, 0);
}

export default function AdminPage() {
  const [hours, setHours] = useState(24 * 7);
  const [stats, setStats] = useState<Stats | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    if (DEMO) {
      // Static demo build: fictional sample data, no API.
      const t = setTimeout(() => {
        if (cancelled) return;
        setStats(demoStats(hours));
        setLeads(DEMO_LEADS);
        setBookings(DEMO_BOOKINGS);
        setLoading(false);
      }, 350);
      return () => {
        cancelled = true;
        clearTimeout(t);
      };
    }
    Promise.all([
      fetch(`${API_BASE}/api/admin/stats?since_hours=${hours}`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json()),
      fetch(`${API_BASE}/api/admin/leads`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json()),
      fetch(`${API_BASE}/api/admin/bookings`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json()),
    ])
      .then(([s, l, b]) => {
        if (cancelled) return;
        setStats(s);
        setLeads(l.leads ?? []);
        setBookings(b.bookings ?? []);
      })
      .catch(() => !cancelled && setFailed(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [hours]);

  const totalSessionsInPeriod = stats ? stats.activity.reduce((a, r) => a + r.sessions, 0) : 0;
  const totalLeads = stats ? sumValues(stats.summary.leads_by_tenant) : 0;
  const bookingRows = stats ? Object.values(stats.summary.bookings_by_tenant) : [];
  const totalBookings = bookingRows.reduce((a, r) => a + r.count, 0);
  const totalRevenue = bookingRows.reduce((a, r) => a + r.revenue, 0);
  const leakCount = stats?.leak_attempts.length ?? 0;

  return (
    <main className="page page-wide">
      <div className="page-hero admin-hdr">
        <div>
          <span className="kicker">Operations</span>
          <h1 className="page-title">Ops dashboard</h1>
          <p className="page-sub">Activity, bookings, leads and leak defense across every property.</p>
        </div>
        <div className="range-picker">
          {RANGES.map((r) => (
            <button
              key={r.hours}
              className={`range-btn ${hours === r.hours ? "active" : ""}`}
              onClick={() => setHours(r.hours)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !stats ? (
        <div className="kpi-row">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="kpi-card skeleton" />
          ))}
        </div>
      ) : failed ? (
        <div className="empty">
          <span className="empty-ico"><Icon name="bell" size={26} /></span>
          <p>Couldn&rsquo;t reach the concierge API at <code>{API_BASE}</code>. Is it running?</p>
        </div>
      ) : (
        <>
          <div className="kpi-row">
            {[
              { icon: "chat", tone: "accent", value: totalSessionsInPeriod, prefix: "", label: "Sessions (period)" },
              { icon: "shield", tone: "orange", value: leakCount, prefix: "", label: "Leak attempts blocked" },
              { icon: "user", tone: "purple", value: totalLeads, prefix: "", label: "Leads captured (all-time)" },
              { icon: "calendar", tone: "amber", value: totalBookings, prefix: "", label: "Bookings confirmed" },
              { icon: "money", tone: "green", value: totalRevenue, prefix: "$", label: "Revenue booked" },
            ].map((k, i) => (
              <div key={k.label} className={`kpi-card tone-${k.tone} fade-up`} style={{ animationDelay: `${i * 60}ms` }}>
                <span className="kpi-ico"><Icon name={k.icon} size={18} /></span>
                <div className="kpi-val">
                  <CountUp value={k.value} prefix={k.prefix} duration={900} />
                </div>
                <div className="kpi-label">{k.label}</div>
              </div>
            ))}
          </div>

          <div className="chart-grid">
            <div className="chart-card">
              <div className="chart-card-title">Route distribution by tenant</div>
              {stats && stats.routes.length > 0
                ? <RouteChart data={stats.routes} />
                : <div className="chart-empty">No traffic in this window</div>}
            </div>
            <div className="chart-card">
              <div className="chart-card-title">Avg latency by graph node</div>
              {stats && stats.latency_by_node.length > 0
                ? <LatencyChart data={stats.latency_by_node} />
                : <div className="chart-empty">No traffic in this window</div>}
            </div>
          </div>

          <div className="chart-card chart-card-full">
            <div className="chart-card-title">Activity over time</div>
            {stats && stats.activity.length > 0
              ? <ActivityChart data={stats.activity} />
              : <div className="chart-empty">No traffic in this window</div>}
          </div>

          <div className="admin-tables">
            <div className="table-card">
              <div className="chart-card-title">
                Recent cross-tenant leak attempts
                <span className="table-card-sub">deterministic boundary check, not the LLM</span>
              </div>
              <div className="table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr><th>Session</th><th>Tenant</th><th>Message</th><th>When</th></tr>
                  </thead>
                  <tbody>
                    {stats?.leak_attempts.map((l, i) => (
                      <tr key={i}>
                        <td>
                          <Link href={`/session/${l.session_id}`} className="mono-link">
                            {l.session_id.slice(0, 8)}
                          </Link>
                        </td>
                        <td>
                          <span className={`tenant-badge ${l.tenant_id.startsWith("birch") ? "birchwood" : "juniper"}`}>
                            <span className="dot" />
                            {TENANT_LABELS[l.tenant_id] ?? l.tenant_id}
                          </span>
                        </td>
                        <td className="truncate-cell" title={l.message}>{l.message}</td>
                        <td className="nowrap-cell">{fmtTime(l.created_at)}</td>
                      </tr>
                    ))}
                    {!stats?.leak_attempts.length && (
                      <tr><td colSpan={4} className="table-empty">No leak attempts recorded</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="table-card">
              <div className="chart-card-title">Recent bookings</div>
              <div className="table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr><th>Guest</th><th>Tenant</th><th>Room</th><th>Dates</th><th>Price</th></tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td>{b.guest_name}</td>
                        <td>
                          <span className={`tenant-badge ${b.tenant_id.startsWith("birch") ? "birchwood" : "juniper"}`}>
                            <span className="dot" />
                            {TENANT_LABELS[b.tenant_id] ?? b.tenant_id}
                          </span>
                        </td>
                        <td className="nowrap-cell">{b.room_type}</td>
                        <td className="nowrap-cell">{b.check_in} &rarr; {b.check_out}</td>
                        <td className="nowrap-cell">${Number(b.total_price).toLocaleString()}</td>
                      </tr>
                    ))}
                    {!bookings.length && (
                      <tr><td colSpan={5} className="table-empty">No bookings yet</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="table-card">
              <div className="chart-card-title">Recent leads</div>
              <div className="table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr><th>Tenant</th><th>Contact</th><th>Interest</th><th>When</th></tr>
                  </thead>
                  <tbody>
                    {leads.map((l) => (
                      <tr key={l.id}>
                        <td>
                          <span className={`tenant-badge ${l.tenant_id.startsWith("birch") ? "birchwood" : "juniper"}`}>
                            <span className="dot" />
                            {TENANT_LABELS[l.tenant_id] ?? l.tenant_id}
                          </span>
                        </td>
                        <td className="nowrap-cell">{l.contact ?? "—"}</td>
                        <td className="truncate-cell" title={l.interest ?? ""}>{l.interest ?? "—"}</td>
                        <td className="nowrap-cell">{fmtTime(l.created_at)}</td>
                      </tr>
                    ))}
                    {!leads.length && (
                      <tr><td colSpan={4} className="table-empty">No leads yet</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
}

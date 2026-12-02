"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
} from "recharts";

const TENANT_COLORS: Record<string, string> = {
  birchwood_harbor: "#e0704f",
  juniper_ridge: "#1f8a70",
};
const TENANT_LABELS: Record<string, string> = {
  birchwood_harbor: "Birchwood Harbor",
  juniper_ridge: "Juniper Ridge",
};

const NODE_COLORS: Record<string, string> = {
  supervisor: "#4f46e5",
  retrieval: "#0891b2",
  booking: "#d97706",
  lead: "#7c3aed",
  escalation: "#e11d48",
  boundary: "#ea580c",
  direct: "#64748b",
};

type RouteCount = { route: string; tenant_id: string; n: number };
type LatencyRow = { node: string; n: number; avg_ms: number; max_ms: number };
type ActivityRow = { bucket: string; steps: number; sessions: number };

const TOOLTIP_STYLE = {
  background: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  boxShadow: "0 10px 30px rgba(20,24,48,.12)",
  color: "var(--text)",
  fontSize: 12,
};

export function RouteChart({ data }: { data: RouteCount[] }) {
  const tenants = [...new Set(data.map((d) => d.tenant_id))];
  const routes = [...new Set(data.map((d) => d.route))];
  const pivoted = routes.map((route) => {
    const row: Record<string, string | number> = { route };
    for (const t of tenants) {
      row[t] = data.find((d) => d.route === route && d.tenant_id === t)?.n ?? 0;
    }
    return row;
  });

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={pivoted} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="route" tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "var(--bg)" }} />
        <Legend
          formatter={(v: string) => TENANT_LABELS[v] ?? v}
          wrapperStyle={{ fontSize: 11 }}
        />
        {tenants.map((t) => (
          <Bar key={t} dataKey={t} name={t} fill={TENANT_COLORS[t] ?? "#94a3b8"} radius={[4, 4, 0, 0]} maxBarSize={28} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function LatencyChart({ data }: { data: LatencyRow[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 4, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} unit="ms" />
        <YAxis
          type="category"
          dataKey="node"
          tick={{ fontSize: 11, fill: "var(--text-sec)" }}
          axisLine={false}
          tickLine={false}
          width={76}
        />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          cursor={{ fill: "var(--bg)" }}
          formatter={(v) => [`${v} ms`, "avg latency"]}
        />
        <Bar dataKey="avg_ms" radius={[0, 4, 4, 0]} maxBarSize={18}>
          {data.map((d) => (
            <Cell key={d.node} fill={NODE_COLORS[d.node] ?? "#94a3b8"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ActivityChart({ data }: { data: ActivityRow[] }) {
  const formatted = data.map((d) => ({
    ...d,
    label: new Date(d.bucket).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
    }),
  }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={formatted} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="stepsGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="sessionsGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0891b2" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#0891b2" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Area type="monotone" dataKey="steps" name="graph steps" stroke="#4f46e5" fill="url(#stepsGrad)" strokeWidth={2} />
        <Area type="monotone" dataKey="sessions" name="sessions" stroke="#0891b2" fill="url(#sessionsGrad)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export { TENANT_COLORS, TENANT_LABELS, NODE_COLORS };

"use client";

import { useEffect, useState } from "react";
import Icon from "./Icon";

const ROUTES = [
  { key: "retrieval", icon: "book", title: "Retrieval", desc: "Answers from this hotel's knowledge base only", example: "“What time is check-in?”" },
  { key: "booking", icon: "calendar", title: "Booking", desc: "Checks live inventory, books after explicit confirm", example: "“Any suites Jan 15–18?”" },
  { key: "lead", icon: "user", title: "Lead capture", desc: "Saves contact details for a callback", example: "“Call me about a wedding block”" },
  { key: "escalation", icon: "bell", title: "Escalation", desc: "Flags the hotel team, no over-promising", example: "“My room key stopped working”" },
  { key: "direct", icon: "chat", title: "Small talk", desc: "Warm replies that never invent facts", example: "“Thanks so much!”" },
  { key: "boundary", icon: "shield", title: "Boundary", desc: "Fixed refusal for other properties", example: "“Tell me about the other hotel”" },
];

export default function RouteFlow() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const t = window.setInterval(() => setActive((a) => (a + 1) % ROUTES.length), 2200);
    return () => clearInterval(t);
  }, []);

  const current = ROUTES[active];
  const viaNameCheck = current.key === "boundary";

  return (
    <div className="flow">
      <div className="flow-col">
        <div className="flow-node guest">
          <div className="flow-node-label">Guest message</div>
          <div className="flow-quote" key={current.key}>
            {current.example}
          </div>
        </div>
      </div>

      <div className="flow-link" aria-hidden="true"><span /></div>

      <div className="flow-col flow-stack">
        <div className={`flow-node gate ${viaNameCheck ? "hit" : ""}`}>
          <span className="flow-step">1</span>
          <Icon name="lock" size={18} />
          <div>
            <div className="flow-node-title">Name check</div>
            <div className="flow-node-sub">Deterministic · no LLM · can&rsquo;t be prompt-injected</div>
          </div>
        </div>
        <div className={`flow-node supervisor ${!viaNameCheck ? "hit" : ""}`}>
          <span className="flow-step">2</span>
          <Icon name="route" size={18} />
          <div>
            <div className="flow-node-title">Supervisor</div>
            <div className="flow-node-sub">LLM classifier with recent conversation context</div>
          </div>
        </div>
      </div>

      <div className="flow-link" aria-hidden="true"><span /></div>

      <div className="flow-col">
        <ul className="flow-routes">
          {ROUTES.map((r, i) => (
            <li
              key={r.key}
              className={`flow-route route-${r.key} ${i === active ? "active" : ""}`}
              onMouseEnter={() => setActive(i)}
            >
              <span className="flow-route-icon">
                <Icon name={r.icon} size={16} />
              </span>
              <div>
                <div className="flow-route-title">{r.title}</div>
                <div className="flow-route-desc">{r.desc}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

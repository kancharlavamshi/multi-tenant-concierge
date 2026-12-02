"use client";

import { useEffect, useRef, useState } from "react";
import HotelArt from "../components/HotelArt";
import Icon from "../components/Icon";
import { ROUTE_META, TENANTS, getTenant, type Tenant } from "../lib/tenants";
import { DEMO, demoChat } from "../lib/demo";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

type Msg = {
  role: "user" | "assistant";
  content: string;
  route?: string | null;
};

type ChatState = { sessionId: string | null; messages: Msg[] };

function loadState(tenantId: string): ChatState {
  if (typeof window === "undefined") return { sessionId: null, messages: [] };
  try {
    const raw = window.localStorage.getItem(`concierge-chat:${tenantId}`);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore corrupt storage
  }
  return { sessionId: null, messages: [] };
}

function saveState(tenantId: string, state: ChatState) {
  try {
    window.localStorage.setItem(`concierge-chat:${tenantId}`, JSON.stringify(state));
  } catch {
    // storage unavailable (private mode etc) -- conversation just won't persist
  }
}

export default function ChatPage() {
  const [tenant, setTenant] = useState<Tenant>(TENANTS[0]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Deep link from the landing page: /chat?tenant=juniper_ridge
  useEffect(() => {
    const fromQuery = getTenant(new URLSearchParams(window.location.search).get("tenant"));
    if (fromQuery) setTenant(fromQuery);
  }, []);

  useEffect(() => {
    const state = loadState(tenant.id);
    setSessionId(state.sessionId);
    setMessages(state.messages);
    setError(null);
  }, [tenant.id]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  function switchTenant(t: Tenant) {
    setTenant(t);
    const url = new URL(window.location.href);
    url.searchParams.set("tenant", t.id);
    window.history.replaceState(null, "", url);
  }

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const nextMessages: Msg[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setSending(true);
    setError(null);

    try {
      const res = DEMO ? null : await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        signal: AbortSignal.timeout(60000),
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          tenant_id: tenant.id,
          message: trimmed,
          session_id: sessionId ?? undefined,
        }),
      });
      const data = DEMO
        ? await demoChat(tenant.id, trimmed, sessionId)
        : await res!.json();
      if (!data.ok) {
        setError(data.reason || "The concierge couldn't process that.");
        return;
      }
      const withReply: Msg[] = [
        ...nextMessages,
        { role: "assistant", content: data.reply || "", route: data.route },
      ];
      setMessages(withReply);
      setSessionId(data.session_id);
      saveState(tenant.id, { sessionId: data.session_id, messages: withReply });
    } catch {
      setError("Couldn't reach the concierge API. Is it running on " + API_BASE + "?");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function newConversation() {
    setSessionId(null);
    setMessages([]);
    setError(null);
    saveState(tenant.id, { sessionId: null, messages: [] });
  }

  return (
    <main className={`chat-page theme-${tenant.cls}`}>
      <aside className="hotel-panel">
        <div className="hotel-panel-art" key={tenant.id}>
          <HotelArt cls={tenant.cls} />
          <div className="hotel-panel-shade" />
          <div className="hotel-panel-title">
            <span className="hotel-loc">
              <Icon name="pin" size={13} /> {tenant.location}
            </span>
            <h1>{tenant.label}</h1>
          </div>
        </div>

        <div className="switcher" role="tablist" aria-label="Choose a hotel">
          {TENANTS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={t.id === tenant.id}
              className={`switch-btn ${t.cls} ${t.id === tenant.id ? "active" : ""}`}
              onClick={() => switchTenant(t)}
            >
              <span className={`avatar ${t.cls} sm`}>{t.initial}</span>
              {t.short}
            </button>
          ))}
        </div>

        <div className="hotel-panel-body">
          <p className="hotel-tag">{tenant.tagline}</p>
          <div className="hotel-facts">
            {tenant.facts.map((f) => (
              <span key={f.label} className="fact">
                <Icon name={f.icon} size={15} />
                <span>
                  <b>{f.label}</b> {f.value}
                </span>
              </span>
            ))}
          </div>
          <div className="panel-label">Rooms</div>
          <div className="hotel-rooms">
            {tenant.rooms.map((r) => (
              <button
                key={r.name}
                className="room room-btn"
                onClick={() => send(`Is the ${r.name} available next weekend?`)}
                disabled={sending}
                title={`Ask about the ${r.name}`}
              >
                <Icon name="bed" size={15} />
                <span className="room-name">{r.name}</span>
                <span className="room-rate">${r.rate}<small>/night</small></span>
              </button>
            ))}
          </div>
          <p className="panel-note">
            <Icon name="shield" size={14} /> This concierge only knows about {tenant.short}. Ask it about the
            other hotel and see what happens.
          </p>
        </div>
      </aside>

      <section className="chat-shell">
        <header className="chat-head">
          <span className={`avatar ${tenant.cls}`}>{tenant.initial}</span>
          <div className="chat-head-info">
            <div className="chat-head-title">{tenant.label} Concierge</div>
            <div className="chat-head-sub">
              <span className="live-dot" /> Online · usually replies in seconds
            </div>
          </div>
          <button className="btn btn-soft" onClick={newConversation} title="Start a new session">
            <Icon name="plus" size={15} /> <span className="hide-sm">New chat</span>
          </button>
        </header>

        <div className="chat-window" ref={scrollRef}>
          {messages.length === 0 && (
            <div className="chat-empty fade-up" key={tenant.id}>
              <span className={`avatar ${tenant.cls} lg`}>{tenant.initial}</span>
              <h2>Welcome to {tenant.label}</h2>
              <p>Ask about policies and amenities, check room availability, or book a stay.</p>
              <div className="chat-suggestions">
                {tenant.suggestions.map((s, i) => (
                  <button
                    key={s}
                    className="chat-suggestion"
                    style={{ animationDelay: `${120 + i * 70}ms` }}
                    onClick={() => send(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => {
            const meta = m.route ? ROUTE_META[m.route] : null;
            return (
              <div key={i} className={`msg ${m.role} pop`}>
                {m.role === "assistant" && <span className={`avatar ${tenant.cls} xs`}>{tenant.initial}</span>}
                <div className="bubble">
                  {m.content}
                  {m.role === "assistant" && meta && (
                    <span className={`route-chip route-${m.route}`}>
                      <Icon name={meta.icon} size={12} strokeWidth={2} />
                      {meta.label}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="msg assistant pop">
              <span className={`avatar ${tenant.cls} xs`}>{tenant.initial}</span>
              <div className="bubble typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}

          {error && (
            <div className="chat-error pop">
              <Icon name="bell" size={15} /> {error}
            </div>
          )}
        </div>

        <form
          className="chat-input-row"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            ref={inputRef}
            className="chat-input"
            placeholder={`Message ${tenant.short}…`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            aria-label="Message"
          />
          <button className="chat-send" type="submit" disabled={sending || !input.trim()} aria-label="Send">
            <Icon name="send" size={18} />
          </button>
        </form>
      </section>
    </main>
  );
}

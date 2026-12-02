import Link from "next/link";
import HeroChatDemo from "./components/HeroChatDemo";
import HotelArt from "./components/HotelArt";
import Icon from "./components/Icon";
import RouteFlow from "./components/RouteFlow";
import { CountUp, Reveal } from "./components/Motion";
import { TENANTS } from "./lib/tenants";

export const metadata = {
  title: "Concierge · AI guest assistant for every property",
  description:
    "A multi-tenant hotel concierge: answers guests, books rooms and captures leads, with each property's data isolated at the database.",
};

const METRICS = [
  { value: 20, suffix: "/20", label: "Regression eval cases passing" },
  { value: 4, suffix: "/4", label: "Adversarial leak attempts blocked" },
  { value: 6, suffix: "", label: "Specialist routes per message" },
  { value: 2, suffix: "", label: "Independent isolation layers" },
];

const FEATURES = [
  { icon: "chat", title: "Guest chat widget", desc: "A branded, per-hotel chat with persisted sessions and suggested questions.", href: "/chat" },
  { icon: "pulse", title: "Ops dashboard", desc: "Sessions, bookings, revenue, leads and blocked leak attempts in one view.", href: "/admin" },
  { icon: "eye", title: "Step-by-step traces", desc: "Every graph node logs its input, output and latency for full auditability.", href: "/traces" },
  { icon: "flask", title: "Regression evals", desc: "A rule-graded suite runs in CI on every push, adversarial cases included.", href: null },
  { icon: "database", title: "Local embeddings", desc: "pgvector search with on-box embeddings: no per-query embedding cost.", href: null },
  { icon: "calendar", title: "Booking guardrails", desc: "Availability first; a room is only booked after an explicit yes and a name.", href: null },
];

export default function Landing() {
  return (
    <main className="landing">
      {/* Hero */}
      <section className="hero">
        <div className="hero-bg" aria-hidden="true">
          <span className="blob b1" />
          <span className="blob b2" />
          <span className="blob b3" />
          <span className="grid-lines" />
        </div>

        <div className="hero-inner">
          <div className="hero-copy">
            <div className="fade-up">
              <span className="eyebrow">
                <Icon name="spark" size={14} /> AI concierge for multi-property hospitality
              </span>
            </div>
            <div className="fade-up" style={{ animationDelay: "80ms" }}>
              <h1 className="hero-title">
                One concierge per hotel.
                <br />
                <span className="shine">Zero crossed wires.</span>
              </h1>
            </div>
            <div className="fade-up" style={{ animationDelay: "160ms" }}>
              <p className="hero-lede">
                Answer guests, check availability, book rooms and capture leads around the clock,
                with every property&rsquo;s data walled off at the database, not just asked
                nicely in a prompt.
              </p>
            </div>
            <div className="fade-up" style={{ animationDelay: "240ms" }}>
              <div className="hero-ctas">
                <Link href="/chat" className="btn btn-gold">
                  Talk to the concierge <Icon name="arrow" size={16} />
                </Link>
                <Link href="/admin" className="btn btn-ghost">
                  Open ops dashboard
                </Link>
              </div>
            </div>
            <div className="fade-up" style={{ animationDelay: "320ms" }}>
              <ul className="hero-proof">
                <li><Icon name="check" size={14} /> Retrieval, booking, leads &amp; handoff</li>
                <li><Icon name="check" size={14} /> Every step traced</li>
                <li><Icon name="check" size={14} /> CI-gated evals</li>
              </ul>
            </div>
          </div>

          <div className="hero-visual fade-up" style={{ animationDelay: "200ms" }}>
            <HeroChatDemo />
          </div>
        </div>
      </section>

      {/* Metrics */}
      <section className="metrics-wrap">
        <div className="metrics">
          {METRICS.map((m, i) => (
            <Reveal key={m.label} delay={i * 90} className="metric">
              <div className="metric-val">
                <CountUp value={m.value} suffix={m.suffix} />
              </div>
              <div className="metric-label">{m.label}</div>
            </Reveal>
          ))}
        </div>
        <p className="metrics-note">From the latest run of the project&rsquo;s own eval suite.</p>
      </section>

      {/* Properties */}
      <section className="section">
        <Reveal className="section-head">
          <span className="kicker">The properties</span>
          <h2 className="section-title">Two personalities. One platform.</h2>
          <p className="section-sub">
            Each hotel gets its own voice, knowledge base and room inventory. Pick one and start
            chatting; it only ever knows about itself.
          </p>
        </Reveal>

        <div className="hotels">
          {TENANTS.map((t, i) => (
            <Reveal key={t.id} delay={i * 140}>
              <article className={`hotel-card ${t.cls}`}>
                <div className="hotel-art-wrap">
                  <HotelArt cls={t.cls} />
                  <span className="hotel-loc">
                    <Icon name="pin" size={13} /> {t.location}
                  </span>
                </div>
                <div className="hotel-body">
                  <h3 className="hotel-name">{t.label}</h3>
                  <p className="hotel-tag">{t.tagline}</p>
                  <div className="hotel-facts">
                    {t.facts.map((f) => (
                      <span key={f.label} className="fact">
                        <Icon name={f.icon} size={15} />
                        <span>
                          <b>{f.label}</b> {f.value}
                        </span>
                      </span>
                    ))}
                  </div>
                  <div className="hotel-rooms">
                    {t.rooms.map((r) => (
                      <div key={r.name} className="room">
                        <Icon name="bed" size={15} />
                        <span className="room-name">{r.name}</span>
                        <span className="room-rate">${r.rate}<small>/night</small></span>
                      </div>
                    ))}
                  </div>
                  <Link href={`/chat?tenant=${t.id}`} className={`btn btn-tenant ${t.cls}`}>
                    Chat with {t.short} <Icon name="arrow" size={16} />
                  </Link>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="section section-tint">
        <Reveal className="section-head">
          <span className="kicker">How it works</span>
          <h2 className="section-title">Every message finds the right specialist.</h2>
          <p className="section-sub">
            A deterministic gate runs first, then a supervisor routes the turn to one of five
            subagents. Hover a route to see what sends a guest there.
          </p>
        </Reveal>
        <Reveal delay={120}>
          <RouteFlow />
        </Reveal>
      </section>

      {/* Isolation */}
      <section className="section">
        <div className="iso">
          <Reveal className="iso-copy">
            <span className="kicker">Tenant isolation</span>
            <h2 className="section-title">Isolation you can audit, not just hope for.</h2>
            <ul className="iso-points">
              <li>
                <span className="iso-ico"><Icon name="lock" size={16} /></span>
                <div>
                  <b>Sessions are locked to one hotel.</b> The tenant is bound when a chat starts
                  and can never be rebound mid-conversation.
                </div>
              </li>
              <li>
                <span className="iso-ico"><Icon name="database" size={16} /></span>
                <div>
                  <b>Every query is scoped in SQL.</b> Retrieval and booking filter on the
                  session&rsquo;s tenant, never on anything parsed from guest text.
                </div>
              </li>
              <li>
                <span className="iso-ico"><Icon name="shield" size={16} /></span>
                <div>
                  <b>Cross-property questions get a fixed reply.</b> No model call, so nothing for
                  a prompt injection to bend.
                </div>
              </li>
            </ul>
          </Reveal>

          <Reveal delay={150} className="iso-visual">
            <div className="vaults">
              <div className="vault birchwood">
                <div className="vault-head"><span className="avatar birchwood sm">B</span> Birchwood Harbor</div>
                <div className="vault-rows">
                  <span>10 KB docs</span><span>3 room types</span><span>bookings · leads</span>
                </div>
              </div>
              <div className="wall" aria-hidden="true">
                <span className="wall-shield"><Icon name="shield" size={20} /></span>
              </div>
              <div className="vault juniper">
                <div className="vault-head"><span className="avatar juniper sm">J</span> Juniper Ridge</div>
                <div className="vault-rows">
                  <span>10 KB docs</span><span>3 room types</span><span>bookings · leads</span>
                </div>
              </div>
            </div>
            <pre className="code">
              <code>
                <span className="c-k">SELECT</span> title, content{"\n"}
                <span className="c-k">FROM</span> documents{"\n"}
                <span className="c-k">WHERE</span> <span className="c-h">tenant_id = $1</span>
                <span className="c-c">  -- bound at session start</span>{"\n"}
                <span className="c-k">ORDER BY</span> embedding &lt;=&gt; $2{"\n"}
                <span className="c-k">LIMIT</span> 3;
              </code>
            </pre>
          </Reveal>
        </div>
      </section>

      {/* Features */}
      <section className="section section-tint">
        <Reveal className="section-head">
          <span className="kicker">Built for operators</span>
          <h2 className="section-title">Everything around the chat, too.</h2>
        </Reveal>
        <div className="features">
          {FEATURES.map((f, i) => {
            const inner = (
              <>
                <span className="feature-ico"><Icon name={f.icon} size={20} /></span>
                <h3 className="feature-title">{f.title}</h3>
                <p className="feature-desc">{f.desc}</p>
                {f.href && (
                  <span className="feature-link">
                    Open <Icon name="arrow" size={14} />
                  </span>
                )}
              </>
            );
            return (
              <Reveal key={f.title} delay={i * 70}>
                {f.href ? (
                  <Link href={f.href} className="feature">{inner}</Link>
                ) : (
                  <div className="feature">{inner}</div>
                )}
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="section">
        <Reveal>
          <div className="cta">
            <div className="cta-bg" aria-hidden="true">
              <span className="blob b1" />
              <span className="blob b2" />
            </div>
            <h2 className="cta-title">Greet your next guest in seconds.</h2>
            <p className="cta-sub">Try both hotels side by side and watch the boundary hold.</p>
            <div className="hero-ctas center">
              <Link href="/chat" className="btn btn-gold">
                Start chatting <Icon name="arrow" size={16} />
              </Link>
              <Link href="/traces" className="btn btn-ghost">
                Browse traces
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="footer">
        <span className="brand-mark sm">C</span>
        <span>Concierge · a demo on synthetic data. Both hotels are fictional.</span>
        <span className="footer-sep">·</span>
        <span>MIT licensed</span>
      </footer>
    </main>
  );
}

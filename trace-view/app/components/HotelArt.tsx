// Hand-built, animated SVG scenes for the two fictional hotels -- no stock
// photos, nothing to license, and they scale crisply at any size. Motion is
// pure CSS (see .art-* in globals.css), so prefers-reduced-motion stills it.
import { useId } from "react";

type Cls = "birchwood" | "juniper";

// Deterministic pseudo-random so server and client render identical markup.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const r1 = rng(7);
const STARS = Array.from({ length: 70 }, () => ({
  x: Math.round(r1() * 600),
  y: Math.round(r1() * 210),
  r: +(0.4 + r1() * 1.3).toFixed(2),
  d: +(-(r1() * 6)).toFixed(2),
  t: +(2.5 + r1() * 4).toFixed(2),
}));

const r2 = rng(42);
const FLAKES = Array.from({ length: 46 }, () => ({
  x: Math.round(r2() * 620 - 10),
  r: +(0.8 + r2() * 1.8).toFixed(2),
  dur: +(7 + r2() * 9).toFixed(2),
  delay: +(-(r2() * 16)).toFixed(2),
  drift: Math.round((r2() - 0.5) * 60),
}));

const r3 = rng(99);
const CLOUDS = Array.from({ length: 4 }, (_, i) => ({
  x: Math.round(i * 170 + r3() * 60),
  y: Math.round(40 + r3() * 70),
  w: Math.round(70 + r3() * 70),
  dur: Math.round(60 + r3() * 50),
}));

function Pine({ x, y, h, fill }: { x: number; y: number; h: number; fill: string }) {
  const w = h * 0.55;
  return (
    <g>
      <rect x={x - h * 0.03} y={y - h * 0.08} width={h * 0.06} height={h * 0.1} fill="#1a120d" />
      {[0, 0.3, 0.55].map((t, i) => {
        const top = y - h + t * h;
        const bw = w * (1 - i * 0.22);
        const base = top + h * 0.48;
        return (
          <g key={i}>
            <polygon points={`${x},${top} ${x - bw / 2},${base} ${x + bw / 2},${base}`} fill={fill} />
            <polygon
              points={`${x},${top} ${x - bw * 0.16},${top + h * 0.14} ${x},${top + h * 0.11} ${x + bw * 0.16},${top + h * 0.14}`}
              fill="#e9f1f8"
              opacity={0.85}
            />
          </g>
        );
      })}
    </g>
  );
}

function Birchwood({ id }: { id: string }) {
  const u = (n: string) => `${id}-${n}`;
  return (
    <>
      <defs>
        <linearGradient id={u("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d2852" />
          <stop offset="0.42" stopColor="#7d4f86" />
          <stop offset="0.72" stopColor="#ef8a6b" />
          <stop offset="1" stopColor="#ffd28d" />
        </linearGradient>
        <radialGradient id={u("sun")}>
          <stop offset="0" stopColor="#fff4d6" stopOpacity="1" />
          <stop offset="0.35" stopColor="#ffc46e" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff9a6b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={u("water")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9967a" />
          <stop offset="0.22" stopColor="#6c4f80" />
          <stop offset="1" stopColor="#141d3d" />
        </linearGradient>
        <linearGradient id={u("beam")} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#fff1c2" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff1c2" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={u("win")}>
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="600" height="400" fill={`url(#${u("sky")})`} />

      {CLOUDS.map((c, i) => (
        <g key={i} className="art-cloud" style={{ animationDuration: `${c.dur}s` }}>
          <ellipse cx={c.x} cy={c.y} rx={c.w} ry={c.w * 0.14} fill="#ffd8c2" opacity="0.28" />
          <ellipse cx={c.x + c.w * 0.3} cy={c.y - 6} rx={c.w * 0.5} ry={c.w * 0.1} fill="#ffe6d4" opacity="0.22" />
        </g>
      ))}

      <circle cx="300" cy="246" r="140" fill={`url(#${u("sun")})`} className="art-sun-glow" />
      <circle cx="300" cy="246" r="36" fill="#fff0c7" />

      <path d="M0 246 Q70 214 150 232 T300 226 T450 218 T600 236 V262 H0z" fill="#4b3b6a" opacity="0.75" />
      <rect y="256" width="600" height="144" fill={`url(#${u("water")})`} />

      <g className="art-shimmer">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <rect key={i} x={300 - (60 - i * 7)} y={264 + i * 12} width={(60 - i * 7) * 2} height="2.2" rx="1.1" fill="#ffd9a0" opacity={0.75 - i * 0.08} />
        ))}
      </g>

      <g className="art-waves">
        {[300, 334, 370].map((y, i) => (
          <path
            key={i}
            d={`M0 ${y} ${Array.from({ length: 24 }, () => "q 25 -5 50 0").join(" ")}`}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.12 - i * 0.025}
            strokeWidth="1.4"
            transform={`translate(${-i * 18} 0)`}
          />
        ))}
      </g>

      {/* Inn on the left headland */}
      <path d="M0 250 Q80 246 170 252 Q235 258 268 272 Q190 280 0 284z" fill="#221b3c" />
      <ellipse cx="120" cy="270" rx="120" ry="20" fill={`url(#${u("win")})`} opacity="0.35" />
      <rect x="40" y="188" width="150" height="68" fill="#3a2d57" />
      <polygon points="30,190 115,140 200,190" fill="#2a2145" />
      <rect x="160" y="146" width="12" height="26" fill="#2a2145" />
      <rect x="190" y="214" width="46" height="42" fill="#342850" />
      <polygon points="186,216 213,196 240,216" fill="#271f40" />
      {[
        [56, 206], [86, 206], [140, 206], [56, 230], [86, 230], [140, 230], [200, 226], [220, 226], [110, 166],
      ].map(([x, y], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width={i === 8 ? 10 : 14}
          height={i === 8 ? 12 : 13}
          rx="1.5"
          fill="#ffcf78"
          className="art-window"
          style={{ animationDelay: `${((i * 0.73) % 4).toFixed(2)}s` }}
        />
      ))}
      <rect x="110" y="230" width="18" height="26" rx="2" fill="#ffb956" />

      {/* Dock */}
      <rect x="196" y="262" width="110" height="4" fill="#3d2c3f" />
      {[204, 228, 252, 276, 300].map((x) => (
        <rect key={x} x={x} y="262" width="3" height="14" fill="#2b1f33" />
      ))}

      {/* Lighthouse */}
      <path d="M410 268 Q432 246 488 243 Q552 241 600 252 V286 Q520 282 410 268z" fill="#1c1a36" />
      <polygon points="478,132 140,92 140,176" fill={`url(#${u("beam")})`} className="art-beam" />
      <polygon points="461,246 495,246 488,150 468,150" fill="#f4eee4" />
      <polygon points="466,224 490,224 491.7,236 464.3,236" fill="#c0443f" />
      <polygon points="468.6,192 487.4,192 488.6,204 467.4,204" fill="#c0443f" />
      <polygon points="470.6,162 485.4,162 486.2,172 469.8,172" fill="#c0443f" />
      <rect x="462" y="142" width="32" height="8" rx="1" fill="#2a2440" />
      <rect x="469" y="124" width="18" height="18" fill="#fff0b3" className="art-lamp" />
      <polygon points="464,124 492,124 478,108" fill="#b23b3b" />

      {/* Sailboat */}
      <g className="art-bob">
        <g transform="translate(372 318)">
          <path d="M-34 0 H34 L24 11 H-24z" fill="#2a2147" />
          <rect x="-1" y="-58" width="2" height="58" fill="#2a2147" />
          <polygon points="2,-56 2,-4 32,-4" fill="#fdf3e3" />
          <polygon points="-2,-46 -2,-4 -24,-4" fill="#f6d9c3" />
          <path d="M-30 15 H30" stroke="#ffd9a0" strokeOpacity="0.35" strokeWidth="2" />
        </g>
      </g>

      {/* Birds */}
      <g className="art-birds" fill="none" stroke="#2a1f3f" strokeWidth="1.6" strokeLinecap="round">
        <path d="M200 110 q6 -6 12 0 q6 -6 12 0" />
        <path d="M232 96 q5 -5 10 0 q5 -5 10 0" />
        <path d="M180 128 q4 -4 8 0 q4 -4 8 0" />
      </g>

      <rect y="340" width="600" height="60" fill="#0e1430" opacity="0.35" />
    </>
  );
}

function Juniper({ id }: { id: string }) {
  const u = (n: string) => `${id}-${n}`;
  return (
    <>
      <defs>
        <linearGradient id={u("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#060b22" />
          <stop offset="0.55" stopColor="#13284b" />
          <stop offset="1" stopColor="#3d6686" />
        </linearGradient>
        <linearGradient id={u("aurora")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#34d399" />
          <stop offset="0.5" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
        <radialGradient id={u("moon")}>
          <stop offset="0" stopColor="#fdf7e3" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fdf7e3" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("spill")}>
          <stop offset="0" stopColor="#ffc865" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffc865" stopOpacity="0" />
        </radialGradient>
        <filter id={u("blur")} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      <rect width="600" height="400" fill={`url(#${u("sky")})`} />

      {STARS.map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill="#fff"
          className="art-star"
          style={{ animationDelay: `${s.d}s`, animationDuration: `${s.t}s` }}
        />
      ))}

      <g className="art-aurora" filter={`url(#${u("blur")})`}>
        <path d="M-60 130 C 90 60, 200 170, 330 100 S 560 50, 680 120" stroke={`url(#${u("aurora")})`} strokeWidth="46" fill="none" opacity="0.5" />
        <path d="M-60 160 C 120 110, 240 190, 380 140 S 580 110, 680 160" stroke={`url(#${u("aurora")})`} strokeWidth="22" fill="none" opacity="0.35" />
      </g>

      <circle cx="480" cy="78" r="70" fill={`url(#${u("moon")})`} />
      <circle cx="480" cy="78" r="24" fill="#f7f1df" />
      <circle cx="472" cy="72" r="4" fill="#e6dec6" />
      <circle cx="487" cy="86" r="3" fill="#e6dec6" />

      <path d="M0 262 L70 192 L120 222 L190 140 L262 212 L320 170 L400 232 L470 150 L540 206 L600 176 V300 H0z" fill="#2b4a6e" />
      <polygon points="175,158 190,140 206,160 196,155 189,163 182,155" fill="#dfe9f3" opacity="0.85" />
      <polygon points="455,167 470,150 486,167 477,162 470,170 463,163" fill="#dfe9f3" opacity="0.85" />
      <polygon points="309,182 320,170 332,182 324,179 319,185" fill="#dfe9f3" opacity="0.8" />

      <path d="M0 302 L90 232 L150 270 L230 214 L302 282 L382 240 L452 292 L530 236 L600 272 V340 H0z" fill="#1a3150" />
      <polygon points="213,232 230,214 248,233 238,229 230,237 222,229" fill="#e6eef6" />
      <polygon points="515,252 530,236 546,252 537,248 530,255 523,248" fill="#e6eef6" />
      <polygon points="77,243 90,232 103,243 95,241 89,246" fill="#e6eef6" />

      <path d="M0 330 Q150 304 300 322 T600 314 V400 H0z" fill="#e7eef6" />
      <path d="M0 352 Q170 336 320 350 T600 342 V400 H0z" fill="#d2dde9" />

      {[
        [24, 336, 70], [58, 342, 52], [96, 334, 84], [140, 340, 58], [180, 337, 46], [214, 344, 40],
        [520, 336, 78], [556, 342, 60], [588, 335, 70], [488, 344, 44], [268, 350, 34],
      ].map(([x, y, h], i) => (
        <Pine key={i} x={x} y={y} h={h} fill={i % 2 ? "#13304a" : "#0e2439"} />
      ))}

      <ellipse cx="395" cy="346" rx="110" ry="16" fill={`url(#${u("spill")})`} className="art-window" />

      {/* A-frame lodge */}
      <rect x="418" y="262" width="11" height="32" fill="#2a1c15" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx="423" cy="256" r={6 + i * 2} fill="#c9d6e4" className="art-smoke" style={{ animationDelay: `${i * 1.3}s` }} />
      ))}
      <polygon points="336,344 395,258 454,344" fill="#3b2a21" />
      <polygon points="352,344 395,280 438,344" fill="#5a3e2d" />
      <polygon points="395,288 371,326 419,326" fill="#ffc865" className="art-window" />
      <path d="M395 288 V326 M383 307 H407" stroke="#5a3e2d" strokeWidth="2" />
      <rect x="386" y="328" width="18" height="16" fill="#ffb347" />
      <path d="M334 345 L395 256 L456 345" stroke="#f1f6fb" strokeWidth="5" fill="none" strokeLinejoin="round" />

      {FLAKES.map((f, i) => (
        <circle
          key={i}
          cx={f.x}
          cy={0}
          r={f.r}
          fill="#fff"
          opacity="0.85"
          className="art-flake"
          style={{
            animationDuration: `${f.dur}s`,
            animationDelay: `${f.delay}s`,
            ["--drift" as string]: `${f.drift}px`,
          }}
        />
      ))}
    </>
  );
}

export default function HotelArt({ cls, className }: { cls: Cls; className?: string }) {
  const id = "art" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      viewBox="0 0 600 400"
      preserveAspectRatio="xMidYMid slice"
      className={`hotel-art ${className ?? ""}`}
      role="img"
      aria-label={cls === "birchwood" ? "Illustration of a harbor inn and lighthouse at sunset" : "Illustration of a mountain lodge under the northern lights"}
    >
      {cls === "birchwood" ? <Birchwood id={id} /> : <Juniper id={id} />}
    </svg>
  );
}

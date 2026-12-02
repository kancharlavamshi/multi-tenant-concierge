"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/chat", label: "Chat" },
  { href: "/admin", label: "Ops" },
  { href: "/traces", label: "Traces" },
];

export default function NavLinks() {
  const pathname = usePathname();
  const onLanding = pathname === "/";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav className={`topnav ${onLanding ? "on-dark" : ""} ${scrolled ? "scrolled" : ""}`}>
      <div className="topnav-inner">
        <Link href="/" className="topnav-brand">
          <span className="brand-mark">C</span>
          <span>Concierge</span>
        </Link>
        <div className="topnav-links">
          {LINKS.map((l) => {
            const active =
              pathname.startsWith(l.href) || (l.href === "/traces" && pathname.startsWith("/session"));
            return (
              <Link key={l.href} href={l.href} className={`topnav-link ${active ? "active" : ""}`}>
                {l.label}
              </Link>
            );
          })}
          <Link href="/chat" className="topnav-cta">
            Try it
          </Link>
        </div>
      </div>
    </nav>
  );
}

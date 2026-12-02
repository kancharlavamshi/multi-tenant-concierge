import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import NavLinks from "./NavLinks";
import { DEMO } from "./lib/demo";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display", axes: ["opsz", "SOFT"] });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata = {
  title: "Concierge",
  description: "AI guest concierge for multi-property hotels: chat, ops dashboard, and agent traces.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <NavLinks />
        {children}
        {DEMO && (
          <a className="demo-pill" href="https://github.com/kancharlavamshi/multi-tenant-concierge" target="_blank" rel="noreferrer">
            <span className="demo-pill-dot" /> Live demo · scripted replies &amp; sample data · <u>run the real AI</u>
          </a>
        )}
      </body>
    </html>
  );
}

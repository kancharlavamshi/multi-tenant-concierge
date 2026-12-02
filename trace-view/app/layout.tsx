import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import NavLinks from "./NavLinks";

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
      </body>
    </html>
  );
}

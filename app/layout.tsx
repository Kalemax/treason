import type { Metadata, Viewport } from "next";
import { Cinzel, Cinzel_Decorative, Inter } from "next/font/google";
// Order matters: theme first (tokens + primitives), then one sheet per area of the UI.
import "./styles/theme.css";
import "./styles/cards.css";
import "./styles/coins.css";
import "./styles/topbar.css";
import "./styles/reference.css";
import "./styles/home.css";
import "./styles/lobby.css";
import "./styles/table.css";
import "./styles/prompt.css";
import "./styles/fx.css";

const display = Cinzel({ subsets: ["latin"], weight: ["600", "800"], variable: "--font-display" });
const logo = Cinzel_Decorative({ subsets: ["latin"], weight: ["700", "900"], variable: "--font-logo" });
const body = Inter({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Treason",
  description: "A multiplayer game of bluffing, bribery and betrayal.",
};

export const viewport: Viewport = { themeColor: "#3f1526" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${logo.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}

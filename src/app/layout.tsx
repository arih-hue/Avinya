import type { Metadata, Viewport } from "next";
import { Fraunces, Hanken_Grotesk, JetBrains_Mono, Syne } from "next/font/google";
import { WorldLoader } from "@/components/scenes/world/WorldLoader";
import { Cursor } from "@/components/layout/Cursor";
import { Nav } from "@/components/layout/Nav";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz", "SOFT", "WONK"],
  style: ["normal", "italic"],
  display: "swap",
});
const syne = Syne({ variable: "--font-syne", subsets: ["latin"], weight: ["500", "700", "800"], display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap" });
const hanken = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "AVINYA 2027 — The Voyage Begins | IIIT Dharwad",
  description:
    "AVINYA 2027, the techno-cultural festival of IIIT Dharwad. 12 — 14 March 2027. Three days, three islands, one voyage.",
  openGraph: {
    title: "AVINYA 2027 — The Voyage Begins",
    description: "The techno-cultural festival of IIIT Dharwad. 12 — 14 March 2027.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#05030a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${syne.variable} ${mono.variable} ${hanken.variable} antialiased`}
    >
      <body className="min-h-dvh">
        <WorldLoader />
        <Cursor />
        <Nav />
        <main className="relative z-10">{children}</main>
      </body>
    </html>
  );
}

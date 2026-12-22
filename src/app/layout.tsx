import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"], variable: "--font-cormorant", display: "swap" });
const dm = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-dm", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono-code", display: "swap" });

export const metadata: Metadata = {
  title: "Sora Sanctuary Nairobi — Holistic Spa, Hair Atelier & Botanical Wellness in Gigiri",
  description:
    "An upscale holistic spa, hair studio and botanical wellness sanctuary on Limuru Road, Gigiri, Nairobi. Explore basalt stone rituals, botanical facials and scalp rituals, and reserve with your preferred therapist.",
  openGraph: {
    title: "Sora Sanctuary Nairobi — Gigiri",
    description: "Holistic spa, hair atelier and botanical wellness sanctuary in Runda · Gigiri, Nairobi.",
    type: "website",
    locale: "en_KE",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${dm.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen bg-[#F3EDE4] text-[#1C1618] antialiased selection:bg-[#9C5B46]/20">{children}</body>
    </html>
  );
}

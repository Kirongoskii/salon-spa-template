import type { Metadata } from "next";
import { Bodoni_Moda, Jost } from "next/font/google";
import "./globals.css";

const cormorant = Bodoni_Moda({ subsets: ["latin"], variable: "--font-cormorant", display: "swap" });
const dm = Jost({ subsets: ["latin"], variable: "--font-dm", display: "swap" });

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
    <html lang="en" className={`${cormorant.variable} ${dm.variable}`}>
      <body className="min-h-screen bg-[#FAF1EE] text-[#3A2430] antialiased selection:bg-[#A4505F]/20">{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import { ConsentGate } from "@/components/onboarding/consent-gate";

export const metadata: Metadata = {
  title: "Beranda & Persetujuan",
  description:
    "Mulai cerita tanpa akun di Jembatan Curhat — pendengar AI nonklinis yang membantu merapikan cerita untuk konselor.",
};

export default function HomePage() {
  const apiTier = process.env.GEMINI_API_TIER === "paid" ? "paid" : "free";

  return <ConsentGate apiTier={apiTier} />;
}

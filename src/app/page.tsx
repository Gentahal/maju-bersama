import type { Metadata } from "next";
import { ConsentGate } from "@/components/onboarding/consent-gate";
import { AmbientBubbles } from "@/components/layout/ambient-bubbles";

export const metadata: Metadata = {
  title: "Beranda",
  description:
    "Ruang tenang untuk merapikan cerita dan menemukan bantuan yang cocok. Nonklinis, tanpa akun.",
};

export default function HomePage() {
  const apiTier = process.env.GEMINI_API_TIER === "paid" ? "paid" : "free";

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <AmbientBubbles />
      <ConsentGate apiTier={apiTier} />
    </div>
  );
}

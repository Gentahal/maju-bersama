import type { Metadata } from "next";
import { ConsentGate } from "@/components/onboarding/consent-gate";
import { AmbientBubbles } from "@/components/layout/ambient-bubbles";
import { isLocalEndpointUrl } from "@/lib/ai/hermes";

export const metadata: Metadata = {
  title: "Beranda",
  description:
    "Ruang tenang untuk merapikan cerita dan menemukan bantuan yang cocok. Nonklinis, tanpa akun.",
};

export default function HomePage() {
  const baseUrl =
    process.env.HERMES_BASE_URL?.trim() || "http://127.0.0.1:8642/v1";
  const providerLabel =
    process.env.AI_PROVIDER_LABEL?.trim() || "Hermes Agent (open-source)";
  const isLocalAi = isLocalEndpointUrl(baseUrl);

  return (
    <div className="mx-auto flex w-full flex-col justify-center py-2 lg:py-6">
      <AmbientBubbles />
      <ConsentGate providerLabel={providerLabel} isLocalAi={isLocalAi} />
    </div>
  );
}

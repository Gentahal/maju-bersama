import type { Metadata } from "next";
import { LiraLanding } from "@/components/landing/lira-landing";
import { isLocalEndpointUrl } from "@/lib/ai/hermes";

export const metadata: Metadata = {
  title: "LIRA — A Little Light Along the Way",
  description:
    "LIRA membantu kamu memahami perasaan, menyusun cerita, dan menemukan arah berikutnya. Pendamping awal, bukan konselor profesional.",
};

export default function HomePage() {
  const baseUrl =
    process.env.HERMES_BASE_URL?.trim() || "http://127.0.0.1:8642/v1";
  const providerLabel =
    process.env.AI_PROVIDER_LABEL?.trim() || "Hermes Agent (open-source)";
  const isLocalAi = isLocalEndpointUrl(baseUrl);

  return (
    <div className="mx-auto w-full">
      <LiraLanding providerLabel={providerLabel} isLocalAi={isLocalAi} />
    </div>
  );
}

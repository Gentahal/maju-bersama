import type { Metadata } from "next";
import { GuidedChat } from "@/components/chat/guided-chat";

export const metadata: Metadata = {
  title: "Percakapan Terpandu",
  description:
    "Ruang bercerita terpandu dengan indikator kedalaman, pengaman krisis deterministik, dan lembar cerita PDF.",
};

export default function CeritaPage() {
  return <GuidedChat />;
}

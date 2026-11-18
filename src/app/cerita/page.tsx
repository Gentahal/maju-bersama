import type { Metadata } from "next";
import { GuidedChat } from "@/components/chat/guided-chat";

export const metadata: Metadata = {
  title: "Cerita",
  description:
    "Ruang bercerita terpandu dengan tali selam, pengaman krisis, dan lembar cerita.",
};

export default function CeritaPage() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <GuidedChat />
    </div>
  );
}

import type { Metadata } from "next";
import { GuidedChat } from "@/components/chat/guided-chat";

export const metadata: Metadata = {
  title: "Cerita",
  description:
    "Cerita ke Lira dan dapatkan ringkasannya.",
};

export default function CeritaPage() {
  return (
    <div className="mx-auto w-full">
      <GuidedChat />
    </div>
  );
}

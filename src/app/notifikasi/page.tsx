import type { Metadata } from "next";
import { Suspense } from "react";
import { ReminderOnboarding } from "@/components/reminders/reminder-onboarding";

export const metadata: Metadata = {
  title: "Pengingat WhatsApp",
  description: "Verifikasi nomor WhatsApp agar Lira bisa menanyakan kabarmu esok hari.",
};

export default function NotifikasiPage() {
  return (
    <Suspense fallback={null}>
      <ReminderOnboarding />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { CounselorDashboard } from "@/components/dashboard/counselor-dashboard";

export const metadata: Metadata = {
  title: "Dasbor Psikolog & Konselor (Service Desk)",
  description:
    "Antrean triase terurut prioritas untuk psikolog klinis & konselor profesional, pembaca Lembar Cerita terstruktur, Human-in-the-Loop Override, dan manajemen status tiket.",
};

export default function CounselorPage() {
  return <CounselorDashboard />;
}


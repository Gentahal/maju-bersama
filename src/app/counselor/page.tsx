import type { Metadata } from "next";
import { CounselorDashboard } from "@/components/dashboard/counselor-dashboard";

export const metadata: Metadata = {
  title: "Dasbor Konselor (Service Desk)",
  description:
    "Antrean triase terurut prioritas, pembaca Lembar Cerita terstruktur, Human-in-the-Loop Override, dan manajemen status tiket.",
};

export default function CounselorPage() {
  return <CounselorDashboard />;
}


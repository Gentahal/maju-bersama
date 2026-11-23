import type { Metadata } from "next";
import { CounselorDashboard } from "@/components/dashboard/counselor-dashboard";

export const metadata: Metadata = {
  title: "Dasbor psikolog",
  description:
    "Baca lembar cerita pengguna dan jadwalkan sesi.",
};

export default function CounselorPage() {
  return <CounselorDashboard />;
}


import type { Metadata } from "next";
import { StudentDashboard } from "@/components/dashboard/student-dashboard";

export const metadata: Metadata = {
  title: "Dasbor",
  description:
    "Catat suasana hati dan pantau ceritamu ke psikolog.",
};

export default function DasborPage() {
  return <StudentDashboard />;
}


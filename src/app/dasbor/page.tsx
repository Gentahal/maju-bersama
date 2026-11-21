import type { Metadata } from "next";
import { StudentDashboard } from "@/components/dashboard/student-dashboard";

export const metadata: Metadata = {
  title: "Dasbor Pengguna",
  description:
    "Check-in harian 60 detik, ringkasan pola mingguan Pattern Agent, pengingat kalender (.ics), dan pantauan tiket konseling.",
};

export default function DasborPage() {
  return <StudentDashboard />;
}


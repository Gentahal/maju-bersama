import type { Metadata } from "next";
import { StudentDashboard } from "@/components/dashboard/student-dashboard";

export const metadata: Metadata = {
  title: "Dasbor Mahasiswa",
  description:
    "Check-in harian 60 detik, ringkasan pola mingguan Pattern Agent, pengingat kalender (.ics), dan pantauan tiket konseling kampus.",
};

export default function MahasiswaPage() {
  return <StudentDashboard />;
}


import type { Metadata } from "next";
import { AdminDashboard } from "@/components/dashboard/admin-dashboard";

export const metadata: Metadata = {
  title: "Dasbor admin",
  description:
    "Statistik anonim, kata kunci krisis, dan daftar layanan.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}


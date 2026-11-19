import type { Metadata } from "next";
import { AdminDashboard } from "@/components/dashboard/admin-dashboard";

export const metadata: Metadata = {
  title: "Dasbor Admin Institusi (Policy & Insights)",
  description:
    "Analitik agregat anonim Pattern & Insights Agent, editor berkas kebijakan berversi, dan manajemen verifikasi direktori layanan.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}


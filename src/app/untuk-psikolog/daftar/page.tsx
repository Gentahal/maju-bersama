import type { Metadata } from "next";
import { Suspense } from "react";
import { CounselorApplyForm } from "@/components/counselors/counselor-apply-form";

export const metadata: Metadata = {
  title: "Ajukan diri sebagai mitra",
  description: "Lamar sebagai psikolog atau konselor mitra LIRA. Izin praktikmu diverifikasi sebelum akun aktif.",
};

export default function DaftarPsikologPage() {
  return (
    <Suspense fallback={null}>
      <CounselorApplyForm />
    </Suspense>
  );
}

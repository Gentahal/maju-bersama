import { Suspense } from "react";
import type { Metadata } from "next";
import { ServiceDirectory } from "@/components/directory/service-directory";

export const metadata: Metadata = {
  title: "Peta Layanan & Panduan",
  description:
    "Direktori layanan konseling netral beserta panduan sesi pertama dan alur BPJS ke FKTP.",
};

export default function LayananPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-3xl border border-sky-200/20 bg-[#0d1e30]/80 p-8 text-slate-200">
          Memuat Peta Layanan...
        </div>
      }
    >
      <ServiceDirectory />
    </Suspense>
  );
}

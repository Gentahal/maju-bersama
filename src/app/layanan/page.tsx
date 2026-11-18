import type { Metadata } from "next";
import { ServiceDirectory } from "@/components/directory/service-directory";

export const metadata: Metadata = {
  title: "Layanan",
  description:
    "Daftar layanan dukungan yang netral, beserta panduan sesi pertama dan alur BPJS.",
};

export default function LayananPage() {
  return <ServiceDirectory />;
}

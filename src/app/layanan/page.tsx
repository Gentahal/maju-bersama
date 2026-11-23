import type { Metadata } from "next";
import { ServiceDirectory } from "@/components/directory/service-directory";

export const metadata: Metadata = {
  title: "Layanan",
  description:
    "Puskesmas, psikolog, dan layanan krisis, plus panduan BPJS.",
};

export default function LayananPage() {
  return <ServiceDirectory />;
}

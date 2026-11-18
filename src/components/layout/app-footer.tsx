import Link from "next/link";

export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-sky-200/15 bg-[#050f19]/90">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-slate-300 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="max-w-2xl text-slate-300">
          Jembatan Curhat adalah alat bantu refleksi awal dan navigasi layanan
          berbasis nonklinis. Bukan pengganti psikolog, konselor, dokter, atau
          alat diagnosis medis.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link
            href="/layanan"
            className="inline-flex min-h-[44px] items-center text-sky-300 underline decoration-sky-400/50 underline-offset-4 hover:text-sky-200"
          >
            Peta Layanan
          </Link>
          <Link
            href="/tentang"
            className="inline-flex min-h-[44px] items-center text-sky-300 underline decoration-sky-400/50 underline-offset-4 hover:text-sky-200"
          >
            Kebijakan Privasi &amp; Batasan
          </Link>
        </div>
      </div>
    </footer>
  );
}

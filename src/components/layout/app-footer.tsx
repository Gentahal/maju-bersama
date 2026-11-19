import Link from "next/link";

/**
 * DESIGN 8 & 11 — kaki halaman tenang, tanpa ajakan, tanpa promosi.
 */
export function AppFooter() {
  return (
    <footer
      className="mt-auto"
      style={{
        borderTop: "1.5px solid var(--border-dark)",
        backgroundColor: "var(--bg-light)",
      }}
    >
      <div
        className="mx-auto flex w-full max-w-[1140px] flex-col gap-3 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6"
      >
        <p className="t-meta prose-measure">
          Alat bantu refleksi awal dan navigasi layanan. Bukan pengganti
          psikolog, konselor, atau dokter.
        </p>
        <nav aria-label="Tautan kaki halaman" className="flex flex-wrap gap-4">
          <Link href="/layanan" className="btn-text">
            Peta layanan
          </Link>
          <Link href="/tentang" className="btn-text">
            Batasan dan privasi
          </Link>
        </nav>
      </div>
    </footer>
  );
}

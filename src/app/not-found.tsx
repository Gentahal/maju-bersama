import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 py-8 text-center">
      <h1 className="t-h2 font-bold">Halaman tidak ditemukan</h1>
      <p className="t-body" style={{ color: "var(--text-secondary)" }}>
        Alamat yang kamu tuju tidak ada atau sudah pindah.
      </p>
      <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
        <Link href="/" className="btn btn-primary">
          Ke beranda
        </Link>
        <Link href="/cerita" className="btn btn-secondary">
          Mulai bercerita
        </Link>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";

/** Batas galat: pesan ramah dan jalan keluar, bukan layar putih. */
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 py-8 text-center">
      <h1 className="t-h2 font-bold">Ada yang belum berjalan</h1>
      <p className="t-body" style={{ color: "var(--text-secondary)" }}>
        Tenang, ini bukan salahmu. Coba muat ulang bagian ini. Kalau masih bermasalah, kembali
        ke beranda dulu.
      </p>
      <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
        <button type="button" className="btn btn-primary" onClick={reset}>
          Coba lagi
        </button>
        <Link href="/" className="btn btn-secondary">
          Ke beranda
        </Link>
      </div>
      <p className="t-meta">
        Sedang butuh bantuan segera? Hubungi Healing119 di 119 atau 112 kapan saja.
      </p>
    </div>
  );
}

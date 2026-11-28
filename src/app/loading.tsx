/**
 * Kerangka muat untuk semua halaman: tampil seketika saat berpindah rute,
 * sehingga layar tidak terasa kosong menunggu data atau kode halaman.
 */
export default function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-[1140px] flex-col gap-5" role="status" aria-label="Memuat halaman">
      <div className="lira-skeleton h-6 w-24 rounded-full" />
      <div className="lira-skeleton h-9 w-3/4 max-w-md rounded-xl" />
      <div className="lira-skeleton h-4 w-2/3 max-w-lg rounded-lg" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="lira-skeleton h-56 rounded-3xl" />
        <div className="lira-skeleton h-56 rounded-3xl" />
      </div>
      <span className="visually-hidden">Memuat…</span>
    </div>
  );
}

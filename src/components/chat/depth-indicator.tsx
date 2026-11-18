"use client";

const DEPTH_LABELS = [
  {
    depth: "0 m · Permukaan",
    title: "Siap melangkah ke permukaan",
    description: "Ceritamu sudah terangkum untuk langkah berikutnya.",
  },
  {
    depth: "10 m · Permukaan Terang",
    title: "Menyapa & memulai pelan",
    description: "Mengungkapkan apa yang sedang paling terasa.",
  },
  {
    depth: "25 m · Lapisan Tenang",
    title: "Menamai perasaan",
    description: "Mengenali emosi tanpa menghakimi diri sendiri.",
  },
  {
    depth: "40 m · Arus Dalam",
    title: "Memetakan durasi & dampak",
    description: "Melihat sejak kapan dan seberapa mengganggu aktivitas.",
  },
  {
    depth: "55 m · Dasar Refleksi",
    title: "Melihat hal yang sudah dicoba",
    description: "Menghargai usaha yang sudah kamu lakukan sejauh ini.",
  },
  {
    depth: "65 m · Siap Naik",
    title: "Menyusun langkah lanjut",
    description: "Menyiapkan jalan menuju bantuan yang paling pas.",
  },
];

export function DepthIndicator({ depthStep }: { depthStep: number }) {
  const safeIndex = Math.max(0, Math.min(DEPTH_LABELS.length - 1, depthStep));
  const current = DEPTH_LABELS[safeIndex];
  const progressPercent = safeIndex === 0 ? 12 : Math.min(100, safeIndex * 20);

  return (
    <aside
      aria-label="Indikator kedalaman percakapan"
      className="glass-card rounded-2xl border border-sky-300/20 bg-[#0b1d30]/85 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wider text-sky-300 uppercase">
          Kedalaman Cerita
        </span>
        <span className="rounded-full border border-sky-400/30 bg-sky-950/80 px-2.5 py-0.5 text-xs font-medium text-sky-200">
          {current.depth}
        </span>
      </div>

      {/* Vertical/Horizontal ocean depth track */}
      <div className="mt-3 flex items-center gap-3">
        <div
          aria-hidden="true"
          className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800"
        >
          <div
            className="depth-transition h-full rounded-full bg-gradient-to-r from-sky-300 via-cyan-400 to-amber-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <p className="mt-2.5 text-sm font-semibold text-slate-100">
        {current.title}
      </p>
      <p className="mt-0.5 text-xs text-slate-300">{current.description}</p>
    </aside>
  );
}

import type { CounselorProfile } from "@/lib/counselors/directory";

const AVATAR_COLORS = [
  "var(--mint)",
  "var(--mustard)",
  "var(--warm-peach)",
  "var(--surface)",
];

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function colorFor(id: string): string {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

/**
 * Foto psikolog/konselor. Memakai `foto` pada profil bila ada (letakkan file di
 * `public/counselors/` lalu isi `"foto": "/counselors/nama.jpg"` di `src/data/counselors.json`).
 * Tanpa foto, tampil monogram inisial berwarna agar tata letak tetap konsisten.
 */
export function CounselorAvatar({
  profile,
  size = 56,
}: {
  profile: Pick<CounselorProfile, "id" | "nama" | "foto">;
  size?: number;
}) {
  const style = {
    width: size,
    height: size,
    border: "1.5px solid var(--border-dark)",
  } as const;

  if (profile.foto) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- foto kecil statis dari /public
      <img
        src={profile.foto}
        alt={`Foto ${profile.nama}`}
        width={size}
        height={size}
        loading="lazy"
        className="shrink-0 rounded-full object-cover"
        style={style}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={`Foto ${profile.nama} belum tersedia`}
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-[#2D2A26]"
      style={{
        ...style,
        backgroundColor: colorFor(profile.id),
        fontSize: Math.round(size * 0.36),
      }}
    >
      {initialsOf(profile.nama)}
    </span>
  );
}

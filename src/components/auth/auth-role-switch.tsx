import Link from "next/link";

/**
 * Pemilih jenis pendaftaran di atas formulir: pengguna atau psikolog/konselor.
 * Dua jalur ini sengaja dipisah karena syarat dan alurnya berbeda (psikolog melalui verifikasi).
 */
export function AuthRoleSwitch({ active }: { active: "user" | "counselor" }) {
  const base =
    "flex min-h-[44px] flex-1 items-center justify-center rounded-xl px-3 text-center text-sm font-bold";
  return (
    <nav
      aria-label="Jenis pendaftaran"
      className="flex gap-2 rounded-2xl p-1.5"
      style={{ backgroundColor: "var(--surface)", border: "1.5px solid var(--border-dark)" }}
    >
      <Link
        href="/daftar"
        aria-current={active === "user" ? "page" : undefined}
        className={base}
        style={
          active === "user"
            ? { backgroundColor: "var(--mustard)", border: "1.5px solid var(--border-dark)" }
            : { color: "var(--text-secondary)", border: "1.5px solid transparent" }
        }
      >
        Saya pengguna
      </Link>
      <Link
        href="/untuk-psikolog/daftar"
        aria-current={active === "counselor" ? "page" : undefined}
        className={base}
        style={
          active === "counselor"
            ? { backgroundColor: "var(--mustard)", border: "1.5px solid var(--border-dark)" }
            : { color: "var(--text-secondary)", border: "1.5px solid transparent" }
        }
      >
        Saya psikolog / konselor
      </Link>
    </nav>
  );
}

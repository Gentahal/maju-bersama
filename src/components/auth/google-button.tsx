"use client";

/**
 * Tombol "Lanjut dengan Google". Untuk daftar, persetujuan data wajib dicentang dulu
 * (diteruskan sebagai consent=1 lewat state OAuth).
 */
export function GoogleButton({
  intent,
  as = "user",
  consent = false,
  next,
  disabled = false,
  label = "Lanjut dengan Google",
}: {
  intent: "login" | "register";
  /** Konteks peran halaman asal. "counselor" = lamaran mitra psikolog. */
  as?: "user" | "counselor";
  consent?: boolean;
  next?: string | null;
  disabled?: boolean;
  label?: string;
}) {
  const params = new URLSearchParams({ intent, as });
  if (consent) params.set("consent", "1");
  if (next) params.set("next", next);
  const href = `/api/auth/google?${params.toString()}`;

  return (
    <a
      href={disabled ? undefined : href}
      aria-disabled={disabled}
      onClick={(e) => {
        if (disabled) e.preventDefault();
      }}
      className="btn btn-secondary flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#FFFFFF]"
      style={disabled ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
    >
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      <span>{label}</span>
    </a>
  );
}

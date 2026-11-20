export type LiraEmotionState =
  | "neutral"
  | "welcome"
  | "listening"
  | "reflect"
  | "sad"
  | "anxious"
  | "overwhelmed"
  | "angry"
  | "numb"
  | "lonely"
  | "confused"
  | "tired"
  | "hopeful"
  | "relieved"
  | "grateful"
  | "grounded"
  | "curious"
  | "supported"
  | "proud"
  | "thinking"
  | "sorry"
  | "serious"
  | "safe";

export interface LiraEmotionMeta {
  labelId: string;
  labelEn: string;
  description: string;
  group: "Inti & Peran" | "Emosi Sulit" | "Pertumbuhan" | "Antarmuka";
}

export const LIRA_EMOTION_META: Record<LiraEmotionState, LiraEmotionMeta> = {
  neutral: {
    labelId: "Netral",
    labelEn: "Neutral",
    description: "Tenang, siap mendengar",
    group: "Inti & Peran",
  },
  welcome: {
    labelId: "Menyambut",
    labelEn: "Welcome",
    description: "Menyapa dengan hangat tanpa menghakimi",
    group: "Inti & Peran",
  },
  listening: {
    labelId: "Mendengar",
    labelEn: "Listening",
    description: "Menemani pengguna bercerita",
    group: "Inti & Peran",
  },
  reflect: {
    labelId: "Refleksi",
    labelEn: "Reflecting",
    description: "Meninjau ringkasan cerita",
    group: "Inti & Peran",
  },
  sad: {
    labelId: "Sedih",
    labelEn: "Sad",
    description: "Kesedihan divalidasi, tidak dihakimi",
    group: "Emosi Sulit",
  },
  anxious: {
    labelId: "Cemas",
    labelEn: "Anxious",
    description: "Kecemasan — napas pendek, butuh jeda",
    group: "Emosi Sulit",
  },
  overwhelmed: {
    labelId: "Kewalahan",
    labelEn: "Overwhelmed",
    description: "Beban berlebih — ajak berhenti sejenak",
    group: "Emosi Sulit",
  },
  angry: {
    labelId: "Marah",
    labelEn: "Angry",
    description: "Kemarahan — energi yang sah",
    group: "Emosi Sulit",
  },
  numb: {
    labelId: "Hampa",
    labelEn: "Numb",
    description: "Mati rasa — tidak apa-apa belum bisa merasakan",
    group: "Emosi Sulit",
  },
  lonely: {
    labelId: "Kesepian",
    labelEn: "Lonely",
    description: "Kesepian — hadir tanpa menuntut",
    group: "Emosi Sulit",
  },
  confused: {
    labelId: "Bingung",
    labelEn: "Confused",
    description: "Belum tahu harus mulai dari mana",
    group: "Emosi Sulit",
  },
  tired: {
    labelId: "Lelah",
    labelEn: "Tired",
    description: "Kelelahan — istirahat itu sah",
    group: "Emosi Sulit",
  },
  hopeful: {
    labelId: "Berharap",
    labelEn: "Hopeful",
    description: "Harapan — satu langkah kecil",
    group: "Pertumbuhan",
  },
  relieved: {
    labelId: "Lega",
    labelEn: "Relieved",
    description: "Kelegaan — beban sedikit berkurang",
    group: "Pertumbuhan",
  },
  grateful: {
    labelId: "Bersyukur",
    labelEn: "Grateful",
    description: "Rasa syukur — hal kecil yang berarti",
    group: "Pertumbuhan",
  },
  grounded: {
    labelId: "Membumi",
    labelEn: "Grounded",
    description: "Latihan napas & grounding",
    group: "Pertumbuhan",
  },
  curious: {
    labelId: "Ingin Tahu",
    labelEn: "Curious",
    description: "Menjelajah pilihan bantuan",
    group: "Pertumbuhan",
  },
  supported: {
    labelId: "Didampingi",
    labelEn: "Supported",
    description: "Merasa ditemani — bukan sendiri",
    group: "Pertumbuhan",
  },
  proud: {
    labelId: "Bangga",
    labelEn: "Proud",
    description: "Mengapresiasi usaha sendiri",
    group: "Pertumbuhan",
  },
  thinking: {
    labelId: "Memproses",
    labelEn: "Thinking",
    description: "Memproses & merangkai cerita",
    group: "Antarmuka",
  },
  sorry: {
    labelId: "Meminta Maaf",
    labelEn: "Apologetic",
    description: "Batas AI — jujur & rendah hati",
    group: "Antarmuka",
  },
  serious: {
    labelId: "Serius",
    labelEn: "Serious",
    description: "Konteks darurat — tanpa ekspresi ceria",
    group: "Antarmuka",
  },
  safe: {
    labelId: "Aman",
    labelEn: "Safe",
    description: "Status aman — privasi terjaga",
    group: "Antarmuka",
  },
};

/**
 * Komponen Maskot Lira ("A Little Light Along the Way").
 * - Menjaga rasio 240:270 (tidak pernah diregangkan).
 * - Otomatis memakai SVG statis (/lira/svg/) untuk ukuran < 48px sesuai panduan Lira §7,
 *   dan SVG beranimasi CSS (/lira/animated/) untuk ukuran >= 48px.
 * - Mendukung visualisasi reaktif saat Lira berbicara (isSpeaking + speakingLevel).
 */
export function LiraMascot({
  state = "neutral",
  size = 96,
  animated,
  decorative = false,
  alt,
  className = "",
  showBadge = false,
  isSpeaking = false,
  speakingLevel = 0,
  onClick,
}: {
  state?: LiraEmotionState;
  size?: number;
  animated?: boolean;
  decorative?: boolean;
  alt?: string;
  className?: string;
  showBadge?: boolean;
  isSpeaking?: boolean;
  speakingLevel?: number;
  onClick?: () => void;
}) {
  const meta = LIRA_EMOTION_META[state] ?? LIRA_EMOTION_META.neutral;
  const useAnimated = animated ?? size >= 48;
  const folder = useAnimated ? "animated" : "svg";
  const src = `/lira/${folder}/lira-${state}.svg`;
  const height = Math.round((size * 270) / 240);
  const altText = decorative ? "" : (alt ?? `Lira — ${meta.labelId}`);

  const clampedLevel = isSpeaking
    ? Math.min(1, Math.max(0.12, speakingLevel))
    : 0;
  const dynamicLift = isSpeaking ? -Math.round(clampedLevel * 5) : 0;
  const dynamicScale = isSpeaking ? 1 + clampedLevel * 0.045 : 1;

  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`relative inline-flex shrink-0 flex-col items-center justify-center ${
        onClick ? "cursor-pointer" : ""
      } ${className}`}
    >
      {isSpeaking && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-1 rounded-full transition-transform duration-75"
          style={{
            backgroundColor: "var(--mustard)",
            opacity: 0.25 + clampedLevel * 0.3,
            transform: `scale(${1 + clampedLevel * 0.24})`,
            border: "1.5px solid var(--border-dark)",
          }}
        />
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        width={size}
        height={height}
        alt={altText}
        aria-hidden={decorative ? "true" : undefined}
        style={{
          width: size,
          height,
          aspectRatio: "240 / 270",
          objectFit: "contain",
          transform: `translateY(${dynamicLift}px) scale(${dynamicScale})`,
          transition: "transform 85ms ease-out",
        }}
        className="relative z-[1] select-none"
      />
      {showBadge && (
        <span
          className="relative z-[1] mt-1 inline-flex items-center gap-1.5 rounded-full border border-[#2D2A26] bg-[#FAF8F3] px-2.5 py-0.5 text-[0.7rem] font-bold text-[#2D2A26]"
          style={{
            boxShadow: "2px 2px 0px #2D2A26",
            backgroundColor: isSpeaking ? "var(--mustard)" : "#FAF8F3",
          }}
        >
          {isSpeaking && (
            <span
              className="inline-flex h-2.5 items-end gap-0.5"
              aria-hidden="true"
            >
              <span
                className="w-0.5 rounded-full bg-[#2D2A26]"
                style={{
                  height: `${Math.max(3, Math.round(clampedLevel * 10))}px`,
                }}
              />
              <span
                className="w-0.5 rounded-full bg-[#2D2A26]"
                style={{
                  height: `${Math.max(4, Math.round(clampedLevel * 12))}px`,
                }}
              />
              <span
                className="w-0.5 rounded-full bg-[#2D2A26]"
                style={{
                  height: `${Math.max(3, Math.round(clampedLevel * 9))}px`,
                }}
              />
            </span>
          )}
          <span>
            {isSpeaking ? "Lira bicara" : `Lira • ${meta.labelId}`}
          </span>
        </span>
      )}
    </div>
  );
}

/**
 * Komponen Ikon & Lockup Lira untuk Navbar (< 48px), kartu header, dan badge.
 */
export function LiraIcon({
  variant = "default",
  size = 28,
  decorative = true,
  className = "",
}: {
  variant?: "default" | "round" | "mono" | "lockup";
  size?: number;
  decorative?: boolean;
  className?: string;
}) {
  const srcMap = {
    default: "/lira/icons/lira-icon.svg",
    round: "/lira/icons/lira-icon-round.svg",
    mono: "/lira/icons/lira-icon-mono.svg",
    lockup: "/lira/icons/lira-lockup.svg",
  } as const;

  const width = variant === "lockup" ? Math.round((size * 160) / 64) : size;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={srcMap[variant]}
      width={width}
      height={size}
      alt={decorative ? "" : "Lira"}
      aria-hidden={decorative ? "true" : undefined}
      style={{ width, height: size, objectFit: "contain" }}
      className={`shrink-0 select-none ${className}`}
    />
  );
}

/**
 * Memetakan teks pesan / ketikan pengguna secara reaktif ke ekspresi emosi Lira yang empatik.
 */
export function inferLiraEmotionFromText(
  text: string,
  fallback: LiraEmotionState = "listening",
): LiraEmotionState {
  const lower = text.toLowerCase().trim();
  if (!lower) return fallback;

  if (
    /\b(bunuh diri|bundir|akhiri hidup|menyakiti diri|melukai diri|sayat|loncat dari|tidak mau hidup)\b/u.test(
      lower,
    )
  ) {
    return "serious";
  }
  if (
    /\b(kewalahan|numpuk|menumpuk|berat banget|pusing banget|tidak sanggup|gak sanggup|buntu)\b/u.test(
      lower,
    )
  ) {
    return "overwhelmed";
  }
  if (
    /\b(cemas|takut|panik|deg-degan|khawatir|gelisah|gemetar|skripsi|sidang)\b/u.test(
      lower,
    )
  ) {
    return "anxious";
  }
  if (
    /\b(sedih|menangis|nangis|kecewa|patah hati|duka|kehilangan)\b/u.test(
      lower,
    )
  ) {
    return "sad";
  }
  if (
    /\b(capek|lelah|ngantuk|begadang|kurang tidur|sulit tidur|insomnia|letih)\b/u.test(
      lower,
    )
  ) {
    return "tired";
  }
  if (
    /\b(kesepian|sendirian|sendiri|terisolasi|kamar kos|perantauan|rantau)\b/u.test(
      lower,
    )
  ) {
    return "lonely";
  }
  if (/\b(marah|kesal|kesel|emosi|benci|frustrasi)\b/u.test(lower)) {
    return "angry";
  }
  if (/\b(hampa|kosong|mati rasa|numb|datar)\b/u.test(lower)) {
    return "numb";
  }
  if (/\b(bingung|mulai dari mana|gak tau harus|ragu)\b/u.test(lower)) {
    return "confused";
  }
  if (/\b(lega|mendingan|lebih tenang|berkurang)\b/u.test(lower)) {
    return "relieved";
  }
  if (/\b(terima kasih|makasih|bersyukur|syukur)\b/u.test(lower)) {
    return "grateful";
  }
  if (/\b(berharap|semoga|langkah kecil|optimis)\b/u.test(lower)) {
    return "hopeful";
  }

  return fallback;
}

/**
 * Memetakan skor Mood (1-5), Energi (1-5), dan tag pemicu pada Check-in 60 Detik
 * ke ekspresi Lira yang paling selaras secara real-time.
 */
export function inferLiraEmotionFromCheckIn(
  moodScore: number,
  energyScore: number,
  triggers: ReadonlyArray<string>,
): { state: LiraEmotionState; caption: string } {
  if (moodScore <= 1 && energyScore <= 2) {
    return {
      state: "overwhelmed",
      caption:
        "Hari ini terasa sangat berat dan menguras energi. Tidak apa-apa berhenti sejenak bersama Lira.",
    };
  }
  if (energyScore <= 2 && triggers.includes("Tidur")) {
    return {
      state: "tired",
      caption:
        "Tubuh dan pikiranmu sedang lelah karena kurang istirahat. Istirahat itu sah.",
    };
  }
  if (moodScore <= 2 && triggers.includes("Relasi")) {
    return {
      state: "lonely",
      caption:
        "Lira hadir menemani tanpa menuntut. Kamu tidak harus memikul rasa sepi ini sendirian.",
    };
  }
  if (moodScore <= 2 && triggers.includes("Akademik")) {
    return {
      state: "anxious",
      caption:
        "Tekanan akademik memang bisa membuat napas terasa pendek. Mari ambil satu langkah kecil saja.",
    };
  }
  if (moodScore <= 2) {
    return {
      state: "sad",
      caption:
        "Perasaan sedihmu valid dan tidak dihakimi di sini. Terima kasih sudah jujur pada dirimu.",
    };
  }
  if (energyScore <= 2) {
    return {
      state: "tired",
      caption:
        "Energimu sedang menurun hari ini. Beri ruang bagi dirimu untuk jeda sejenak.",
    };
  }
  if (moodScore === 3 && energyScore === 3) {
    return {
      state: "grounded",
      caption:
        "Ritme hari ini cukup stabil. Pertahankan jeda napas dan langkah kecilmu.",
    };
  }
  if (moodScore >= 4 && energyScore >= 4) {
    return {
      state: "hopeful",
      caption:
        "Ada cahaya dan energi baik hari ini. Apresiasi setiap langkah kecil yang sudah kamu lalui!",
    };
  }
  return {
    state: "relieved",
    caption:
      "Terima kasih sudah menyempatkan check-in 60 detik untuk mengenali perasaanmu hari ini.",
  };
}

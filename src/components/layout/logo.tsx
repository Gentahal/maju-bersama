/**
 * Logo resmi LIRA (A Little Light Along the Way) untuk navbar dan lencana kecil.
 * Menggunakan bentuk penuh karakter Lira (tudung peach #F4BCA9, kelopak #F9D6C8,
 * tunas daun #BCE3C5, mata berbinar #A2D2DF, rona pipi #E9977E, dan bintang #F9D05F).
 */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="28 -4 184 226"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* Tudung Peach */}
      <path
        d="M 120 14 C 142 16 160 27 172 46 C 186 67 194 91 194 115 C 194 143 184 168 168 184 C 152 199 138 204 120 204 C 102 204 88 199 72 184 C 56 168 46 143 46 115 C 46 91 54 67 68 46 C 80 27 98 16 120 14 Z"
        fill="#F4BCA9"
        stroke="#2D2A26"
        strokeWidth="7.5"
        strokeLinejoin="round"
      />
      {/* Wajah Krim */}
      <circle
        cx="120"
        cy="116"
        r="46"
        fill="#FAF8F3"
        stroke="#2D2A26"
        strokeWidth="7"
      />
      {/* Kelopak Pipi Kiri & Kanan */}
      <path
        d="M 90 66 C 71 77 58 98 57 124 C 56 149 67 169 86 178 C 94 181 101 176 99 168 C 88 154 82 136 82 118 C 82 100 85 84 94 70 Z"
        fill="#F9D6C8"
        stroke="#2D2A26"
        strokeWidth="6.2"
        strokeLinejoin="round"
      />
      <path
        d="M 150 66 C 169 77 182 98 183 124 C 184 149 173 169 154 178 C 146 181 139 176 141 168 C 152 154 158 136 158 118 C 158 100 155 84 146 70 Z"
        fill="#F9D6C8"
        stroke="#2D2A26"
        strokeWidth="6.2"
        strokeLinejoin="round"
      />
      {/* Tunas Daun Mint */}
      <path
        d="M 130 30 C 137 18 148 10 161 7"
        fill="none"
        stroke="#2D2A26"
        strokeWidth="12.5"
        strokeLinecap="round"
      />
      <path
        d="M 130 30 C 137 18 148 10 161 7"
        fill="none"
        stroke="#BCE3C5"
        strokeWidth="4.8"
        strokeLinecap="round"
      />
      <path
        d="M 160 8 C 176 0 193 8 192 21 C 191 34 174 39 162 30 C 155 25 155 14 160 8 Z"
        fill="#BCE3C5"
        stroke="#2D2A26"
        strokeWidth="6.2"
        strokeLinejoin="round"
      />
      {/* Rona Pipi Hangat */}
      <ellipse cx="83" cy="133" rx="11" ry="7.5" fill="#E9977E" opacity="0.75" />
      <ellipse cx="157" cy="133" rx="11" ry="7.5" fill="#E9977E" opacity="0.75" />
      {/* Mata Berbinar */}
      <ellipse cx="98" cy="117" rx="9.8" ry="11.8" fill="#2D2A26" />
      <path
        d="M 89.5 119 A 8.4 8.8 0 0 0 106.5 119 Z"
        fill="#A2D2DF"
        opacity="0.55"
      />
      <circle cx="94.8" cy="112.8" r="3.6" fill="#FFFFFF" />
      <ellipse cx="142" cy="117" rx="9.8" ry="11.8" fill="#2D2A26" />
      <path
        d="M 133.5 119 A 8.4 8.8 0 0 0 150.5 119 Z"
        fill="#A2D2DF"
        opacity="0.55"
      />
      <circle cx="138.8" cy="112.8" r="3.6" fill="#FFFFFF" />
      {/* Senyum Hangat */}
      <path
        d="M 111 141 Q 120 149 129 141"
        fill="none"
        stroke="#2D2A26"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      {/* Bintang Kecil Cahaya */}
      <path
        d="M 120 164 L 128 182 L 148 184 L 133 197 L 137 216 L 120 206 L 103 216 L 107 197 L 92 184 L 112 182 Z"
        fill="#F9D05F"
        stroke="#2D2A26"
        strokeWidth="6.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

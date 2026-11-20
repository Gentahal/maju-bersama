export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M 32 6 C 41 7 48 12 52 20 C 56 28 57 37 54 45 C 51 53 43 58 32 58 C 21 58 13 53 10 45 C 7 37 8 28 12 20 C 16 12 23 7 32 6 Z"
        fill="#F4BCA9"
        stroke="#2D2A26"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <circle
        cx="32"
        cy="31"
        r="15.5"
        fill="#FAF8F3"
        stroke="#2D2A26"
        strokeWidth="3.4"
      />
      <path
        d="M 45 13 C 47 9 49 7 52 6"
        fill="none"
        stroke="#2D2A26"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <path
        d="M 45 13 C 47 9 49 7 52 6"
        fill="none"
        stroke="#BCE3C5"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M 52 6 C 57 2 63 4 63 10 C 63 16 56 19 51 13 C 48 10 49 8 52 6 Z"
        fill="#BCE3C5"
        stroke="#2D2A26"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M 54 8 C 56 10 59 12 61 13"
        fill="none"
        stroke="#2D2A26"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.4"
      />
      <ellipse cx="26" cy="30" rx="3.6" ry="4.6" fill="#2D2A26" />
      <ellipse cx="38" cy="30" rx="3.6" ry="4.6" fill="#2D2A26" />
      <path
        d="M 28 38 Q 32 41.5 36 38"
        fill="none"
        stroke="#2D2A26"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {/* jembatan: dek melengkung di atas dua tiang, di atas air */}
      <path d="M2 10c3.4 0 5-2.4 10-2.4S18.6 10 22 10" />
      <path d="M6 10v7" />
      <path d="M18 10v7" />
      <path d="M2 17c2.2 0 2.8-1.4 5-1.4s2.8 1.4 5 1.4 2.8-1.4 5-1.4 2.8 1.4 5 1.4" />
    </svg>
  );
}

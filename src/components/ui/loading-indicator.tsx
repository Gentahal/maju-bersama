"use client";

import { LiraMascot } from "@/components/mascot/lira-mascot";

export function LoadingSpinner({
  size = 18,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`jc-spinner shrink-0 ${className}`.trim()}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2.5"
        opacity="0.24"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LoadingStatusCard({
  title,
  description,
  compact = false,
}: {
  title: string;
  description?: string;
  compact?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`jc-loading-card flex flex-col gap-3 rounded-2xl ${
        compact ? "p-4" : "p-5"
      }`}
      style={{
        backgroundColor: "var(--bg-light)",
        border: "1.5px solid var(--border-dark)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div className="flex items-center gap-3.5">
        <div
          className="flex shrink-0 items-center justify-center rounded-2xl p-1"
          style={{
            backgroundColor: "var(--surface)",
            border: "1.5px solid var(--border-dark)",
            boxShadow: "var(--shadow-xs)",
          }}
        >
          <LiraMascot
            state="thinking"
            size={compact ? 52 : 64}
            decorative
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <LoadingSpinner size={16} />
            <p className="text-[0.9375rem] font-bold text-[#2D2A26]">{title}</p>
          </div>
          {description && (
            <p
              className="mt-1 text-[0.8125rem] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              {description}
            </p>
          )}
        </div>
      </div>

      <div
        className="jc-loading-track h-2 w-full overflow-hidden rounded-full"
        style={{
          backgroundColor: "var(--surface)",
          border: "1px solid var(--border-dark)",
        }}
        aria-hidden="true"
      >
        <div
          className="jc-loading-fill h-full rounded-full"
          style={{ backgroundColor: "var(--mustard)" }}
        />
      </div>
    </div>
  );
}

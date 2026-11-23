"use client";

import selfCareSteps from "@/data/self-care-steps.json";

/** Daftar ringkas langkah coping terkurasi (maks. 3) yang bisa dibuka satu per satu. */
export function CopingStepList({ stepIds }: { stepIds: ReadonlyArray<string> }) {
  const steps = selfCareSteps
    .filter((s) => stepIds.includes(s.id))
    .slice(0, 3);
  if (steps.length === 0) return null;

  return (
    <ul className="space-y-3" style={{ listStyle: "none", padding: 0, margin: 0 }}>
      {steps.map((step) => (
        <li
          key={step.id}
          className="rounded-2xl p-4"
          style={{
            backgroundColor: "var(--surface)",
            border: "1.5px solid var(--border-dark)",
            boxShadow: "var(--shadow-xs)",
          }}
        >
          <details>
            <summary className="cursor-pointer">
              <span className="font-bold text-[#2D2A26]">{step.judul}</span>
              <span className="t-meta ml-2 tnum">{step.durasi}</span>
              <p
                className="mt-1 text-[0.875rem] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                {step.ringkasan}
              </p>
            </summary>
            <ol
              className="mt-2 list-decimal space-y-1 pl-5 text-[0.875rem]"
              style={{ color: "var(--text-secondary)" }}
            >
              {step.langkah.map((instruction, idx) => (
                <li key={idx}>{instruction}</li>
              ))}
            </ol>
          </details>
        </li>
      ))}
    </ul>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { useSessionStore } from "@/store/session-store";
import type {
  ConnectedUser,
  DbTicketStatus,
  DbTriageLevel,
  PolicyConfigRecord,
} from "@/lib/db/connected-store";
import type { ServiceEntry } from "@/lib/services/directory";
import {
  LoadingSpinner,
  LoadingStatusCard,
} from "@/components/ui/loading-indicator";

interface AdminInsightsPayload {
  generatedAt: string;
  privacyGuarantee: string;
  totalStudentsConnected: number;
  totalCheckIns: number;
  totalTickets: number;
  overriddenCount: number;
  followUpResolutionRate: number;
  triageDistribution: Record<DbTriageLevel, number>;
  statusDistribution: Record<DbTicketStatus, number>;
  triggerTrends: Array<{ trigger: string; count: number; percentage: number }>;
  macroInsightSummary: string;
}

export function AdminDashboard() {
  const setConnectedUser = useSessionStore((s) => s.setConnectedUser);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [deniedRole, setDeniedRole] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<ConnectedUser | null>(null);
  const [insights, setInsights] = useState<AdminInsightsPayload | null>(null);
  const [policy, setPolicy] = useState<PolicyConfigRecord | null>(null);
  const [services, setServices] = useState<ServiceEntry[]>([]);

  // Editor Berkas Kebijakan Berversi & Pustaka Langkah Mandiri (PRD F9)
  const [versionInput, setVersionInput] = useState("");
  const [reviewerInput, setReviewerInput] = useState("");
  const [reviewedAtInput, setReviewedAtInput] = useState("");
  const [explicitText, setExplicitText] = useState("");
  const [ambiguousText, setAmbiguousText] = useState("");
  const [newStepTitle, setNewStepTitle] = useState("");
  const [newStepCategory, setNewStepCategory] = useState(
    "Menenangkan Tubuh & Fokus",
  );
  const [newStepDuration, setNewStepDuration] = useState("3 menit");
  const [newStepSummary, setNewStepSummary] = useState("");
  const [newStepLines, setNewStepLines] = useState("");
  const [isSavingPolicy, setIsSavingPolicy] = useState(false);
  const [policySavedMsg, setPolicySavedMsg] = useState<string | null>(null);
  const [verifyingServiceId, setVerifyingServiceId] = useState<string | null>(
    null,
  );

  // Form Tambah Entri Layanan Baru (PRD F9)
  const [newSvcName, setNewSvcName] = useState("");
  const [newSvcType, setNewSvcType] = useState<
    "konselor_kampus" | "puskesmas" | "psikolog" | "layanan_krisis"
  >("puskesmas");
  const [newSvcAddress, setNewSvcAddress] = useState("");
  const [newSvcCity, setNewSvcCity] = useState("Bandung");
  const [newSvcCost, setNewSvcCost] = useState<"gratis" | "bpjs" | "berbayar">(
    "bpjs",
  );
  const [newSvcMode, setNewSvcMode] = useState<
    "daring" | "luring" | "keduanya"
  >("luring");
  const [newSvcPhone, setNewSvcPhone] = useState("");
  const [newSvcHours, setNewSvcHours] = useState(
    "Senin–Jumat 08.00–15.00 WIB",
  );
  const [newSvcNotes, setNewSvcNotes] = useState("");
  const [newSvcSource, setNewSvcSource] = useState(
    "Verifikasi Direktori Admin Kampus",
  );
  const [isAddingService, setIsAddingService] = useState(false);
  const [serviceAddedMsg, setServiceAddedMsg] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    try {
      const sessionRes = await fetch("/api/auth/session", {
        cache: "no-store",
      });
      const sessionData = (await sessionRes.json()) as {
        user: ConnectedUser | null;
      };

      if (!sessionData.user || sessionData.user.role !== "ADMIN") {
        setAdminUser(null);
        setDeniedRole(sessionData.user?.role ?? "GUEST");
        return;
      }

      setDeniedRole(null);
      setAdminUser(sessionData.user);
      setConnectedUser(sessionData.user);

      const res = await fetch("/api/admin/insights", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          insights: AdminInsightsPayload;
          policyConfig: PolicyConfigRecord;
          services: ServiceEntry[];
        };
        setInsights(data.insights);
        setPolicy(data.policyConfig);
        setServices(data.services);
        setVersionInput(data.policyConfig.version);
        setReviewerInput(data.policyConfig.reviewerName);
        setReviewedAtInput(data.policyConfig.reviewedAt);
        setExplicitText(data.policyConfig.explicitCrisis.join("\n"));
        setAmbiguousText(data.policyConfig.ambiguousCrisis.join("\n"));
      }
    } finally {
      setIsLoading(false);
    }
  }, [setConnectedUser]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleDemoAdminLogin = async () => {
    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "ADMIN" }),
      });
      if (res.ok) {
        await loadAdminData();
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingPolicy) return;
    setIsSavingPolicy(true);
    setPolicySavedMsg(null);
    try {
      const baseLibrary = policy?.selfCareLibrary ?? [];
      const parsedSteps = newStepLines
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const updatedSelfCareLibrary =
        newStepTitle.trim() && parsedSteps.length > 0
          ? [
              ...baseLibrary,
              {
                id: `${newStepTitle
                  .trim()
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`,
                judul: newStepTitle.trim(),
                kategori: newStepCategory.trim() || "Pemulihan Mandiri",
                durasi: newStepDuration.trim() || "2–3 menit",
                ringkasan:
                  newStepSummary.trim() ||
                  "Langkah mandiri terkurasi untuk meredakan beban pikiran ringan.",
                langkah: parsedSteps,
                cocokUntuk: ["stres ringan", "kewalahan tugas"],
              },
            ]
          : baseLibrary;

      const res = await fetch("/api/admin/insights", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_policy",
          version: versionInput,
          reviewerName: reviewerInput,
          reviewedAt: reviewedAtInput,
          explicitCrisis: explicitText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          ambiguousCrisis: ambiguousText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          selfCareLibrary: updatedSelfCareLibrary,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { policyConfig: PolicyConfigRecord };
        setPolicy(data.policyConfig);
        setNewStepTitle("");
        setNewStepSummary("");
        setNewStepLines("");
        setPolicySavedMsg(
          `Berkas kebijakan versi ${data.policyConfig.version} (${data.policyConfig.selfCareLibrary.length} langkah mandiri terkurasi) berhasil diperbarui dan tersinkronisasi ke Lapis 0.`,
        );
      }
    } finally {
      setIsSavingPolicy(false);
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAddingService || !newSvcName.trim() || !newSvcAddress.trim()) return;
    setIsAddingService(true);
    setServiceAddedMsg(null);
    try {
      const res = await fetch("/api/admin/insights", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_service",
          nama: newSvcName.trim(),
          jenis: newSvcType,
          alamat: newSvcAddress.trim(),
          kota: newSvcCity.trim() || "Bandung",
          biaya: newSvcCost,
          mode: newSvcMode,
          kebutuhan:
            newSvcType === "layanan_krisis"
              ? ["butuh_segera", "ingin_didengar"]
              : ["ingin_konsultasi", "ingin_didengar"],
          kontak: newSvcPhone.trim() || null,
          whatsapp: newSvcPhone.trim() || null,
          jam: newSvcHours.trim() || "Senin–Jumat 08.00–15.00 WIB",
          catatan:
            newSvcNotes.trim() ||
            "Layanan kesehatan mental terverifikasi di wilayah Bandung.",
          sumber: newSvcSource.trim() || "Verifikasi Admin Kampus",
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          service: ServiceEntry;
          services: ServiceEntry[];
        };
        setServices(data.services);
        setNewSvcName("");
        setNewSvcAddress("");
        setNewSvcPhone("");
        setNewSvcNotes("");
        setServiceAddedMsg(
          `Layanan "${data.service.nama}" berhasil ditambahkan ke Peta Layanan Bandung.`,
        );
      }
    } finally {
      setIsAddingService(false);
    }
  };

  const handleVerifyServiceToday = async (serviceId: string) => {
    setVerifyingServiceId(serviceId);
    const todayIso = new Date().toISOString().slice(0, 10);
    try {
      const res = await fetch("/api/admin/insights", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_service",
          serviceId,
          tanggalVerifikasi: todayIso,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { services: ServiceEntry[] };
        setServices(data.services);
      }
    } finally {
      setVerifyingServiceId(null);
    }
  };

  const handleDeleteSelfCareStep = async (stepId: string) => {
    const res = await fetch("/api/admin/insights", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "delete_self_care_step",
        stepId,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { policyConfig: PolicyConfigRecord };
      setPolicy(data.policyConfig);
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    const res = await fetch("/api/admin/insights", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "delete_service",
        serviceId,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { services: ServiceEntry[] };
      setServices(data.services);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl py-8">
        <LoadingStatusCard
          title="Memuat Dasbor Admin Institusi..."
          description="Mengagregasi tren pemicu stres kampus secara anonim dari Pattern & Insights Agent."
        />
      </div>
    );
  }

  if (!adminUser || deniedRole) {
    return (
      <div className="mx-auto max-w-xl space-y-5 py-6">
        <section className="card-elevated space-y-4">
          <span className="chip chip-warning px-3 py-1 text-[0.75rem] font-bold">
            Pembatasan Akses Berbasis Peran (RBAC · PRD Bagian 15)
          </span>
          <h1 id="konten-utama" tabIndex={-1} className="t-h1 font-bold">
            Halaman Ini Khusus Admin Institusi
          </h1>
          <p className="t-body" style={{ color: "var(--text-secondary)" }}>
            {deniedRole && deniedRole !== "GUEST"
              ? `Akses ditolak untuk peran ${deniedRole}. Sesuai PRD v1.4 Bagian 15, mahasiswa tidak dapat mengakses rute /admin.`
              : "Dasbor Analitik Agregat Anonim & Manajemen Kebijakan hanya dapat diakses oleh akun berhak akses ADMIN."}
          </p>
          <button
            type="button"
            disabled={isLoggingIn}
            onClick={() => void handleDemoAdminLogin()}
            className="btn btn-primary w-full sm:w-auto"
          >
            {isLoggingIn && <LoadingSpinner size={18} />}
            <span>1-Click Login Demo Admin Kemahasiswaan</span>
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1140px] flex-col gap-8">
      {/* Header Dasbor Admin */}
      <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div
            className="chip chip-warning mb-3 px-3.5 py-1.5 text-[0.8125rem] font-bold"
            style={{ boxShadow: "var(--shadow-xs)" }}
          >
            <span>Policy &amp; Macro Insights Manager (F9)</span>
          </div>
          <h1
            id="konten-utama"
            tabIndex={-1}
            className="t-h1 font-bold tracking-tight"
          >
            Dasbor Admin Institusi
          </h1>
          <p
            className="t-body prose-measure mt-1"
            style={{ color: "var(--text-secondary)" }}
          >
            Pemisahan Privasi (PRD Bagian 10): Admin hanya melihat statistik
            agregat untuk kebijakan preventif kampus dan{" "}
            <strong>tidak memiliki akses membaca Lembar Cerita individu</strong>
            .
          </p>
        </div>

        {policy && (
          <span className="chip chip-success px-3.5 py-1.5 text-[0.8125rem] font-bold">
            Kebijakan Aktif: {policy.version}
          </span>
        )}
      </section>

      {/* Ringkasan Analitik Agregat Anonim (Pattern & Insights Agent) */}
      {insights && (
        <section aria-labelledby="agregat-heading" className="space-y-5">
          <h2 id="agregat-heading" className="t-h2 font-bold">
            1. Analitik Agregat Anonim (Pattern &amp; Insights Agent)
          </h2>

          <div
            className="rounded-2xl p-5"
            style={{
              backgroundColor: "var(--soft-blue)",
              border: "1.5px solid var(--border-dark)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <p className="text-xs font-bold tracking-wider uppercase text-[#2D2A26]">
              Ringkasan Tren Kampus
            </p>
            <p className="mt-1 text-base font-bold text-[#2D2A26]">
              {insights.macroInsightSummary}
            </p>
            <p className="mt-1 text-xs text-[#2D2A26]">
              {insights.privacyGuarantee}
            </p>
          </div>

          {/* 4 Kartu Metrik Makro */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card bg-[#FFFFFF]">
              <p className="t-meta">Mahasiswa Terhubung</p>
              <p className="t-h1 tnum mt-1 font-bold">
                {insights.totalStudentsConnected}
              </p>
            </div>
            <div className="card bg-[#FFFFFF]">
              <p className="t-meta">Total Check-in Proaktif</p>
              <p className="t-h1 tnum mt-1 font-bold">
                {insights.totalCheckIns}
              </p>
            </div>
            <div className="card bg-[#FFFFFF]">
              <p className="t-meta">Tiket Konseling Masuk</p>
              <p className="t-h1 tnum mt-1 font-bold">
                {insights.totalTickets}
              </p>
            </div>
            <div className="card bg-[#FFFFFF]">
              <p className="t-meta">Tingkat Tindak Lanjut</p>
              <p className="t-h1 tnum mt-1 font-bold">
                {insights.followUpResolutionRate}%
              </p>
            </div>
          </div>

          {/* Grafik Distribusi Level Triase & Tren Pemicu Stres */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="card-elevated space-y-4">
              <h3 className="t-h3 font-bold">
                Distribusi Level Triase (Agregat)
              </h3>
              <div className="space-y-3">
                {(
                  [
                    ["KRISIS", "Krisis Akut", "var(--warm-peach)"],
                    [
                      "PROFESIONAL",
                      "Perlu Dukungan Profesional",
                      "var(--mustard)",
                    ],
                    ["RINGAN", "Ringan (Langkah Mandiri)", "var(--mint)"],
                  ] as const
                ).map(([lvl, label, color]) => {
                  const count = insights.triageDistribution[lvl];
                  const pct =
                    insights.totalTickets > 0
                      ? Math.round((count / insights.totalTickets) * 100)
                      : 0;
                  return (
                    <div key={lvl} className="space-y-1">
                      <div className="flex justify-between text-[0.875rem] font-semibold">
                        <span>{label}</span>
                        <span className="tnum">
                          {count} tiket ({pct}%)
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full border border-[#2D2A26] bg-[#FAF8F3]">
                        <div
                          style={{
                            width: `${Math.max(8, pct)}%`,
                            backgroundColor: color,
                          }}
                          className="h-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="t-meta">
                Koreksi Human-in-the-Loop Konselor: {insights.overriddenCount}{" "}
                tiket disesuaikan dari level awal AI.
              </p>
            </div>

            <div className="card-elevated space-y-4">
              <h3 className="t-h3 font-bold">
                Tren Pemicu Stres Mahasiswa Kampus
              </h3>
              <div className="space-y-3">
                {insights.triggerTrends.map((item) => (
                  <div key={item.trigger} className="space-y-1">
                    <div className="flex justify-between text-[0.875rem] font-semibold">
                      <span>{item.trigger}</span>
                      <span className="tnum">
                        {item.count} check-in ({item.percentage}%)
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full border border-[#2D2A26] bg-[#FAF8F3]">
                      <div
                        style={{
                          width: `${Math.max(10, Math.min(100, item.percentage))}%`,
                          backgroundColor: "var(--soft-blue)",
                        }}
                        className="h-full"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Editor Berkas Kebijakan Berversi & Manajemen Direktori Layanan */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="policy-editor-heading"
          className="card-elevated space-y-4 lg:col-span-6"
        >
          <div>
            <h2 id="policy-editor-heading" className="t-h2 font-bold">
              2. Editor Berkas Kebijakan Berversi (PolicyConfig)
            </h2>
            <p className="t-meta mt-0.5">
              Perbarui versi rubrik kata kunci krisis deterministik beserta nama
              peninjau psikolog/konselor.
            </p>
          </div>

          <form onSubmit={handleSavePolicy} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pol-version"
                  className="field-label text-[0.875rem]"
                >
                  Nomor Versi Kebijakan
                </label>
                <input
                  id="pol-version"
                  type="text"
                  value={versionInput}
                  onChange={(e) => setVersionInput(e.target.value)}
                  className="field bg-[#FAF8F3] text-base sm:text-[0.9375rem]"
                />
              </div>
              <div>
                <label
                  htmlFor="pol-date"
                  className="field-label text-[0.875rem]"
                >
                  Tanggal Tinjauan
                </label>
                <input
                  id="pol-date"
                  type="date"
                  value={reviewedAtInput}
                  onChange={(e) => setReviewedAtInput(e.target.value)}
                  className="field bg-[#FAF8F3] text-base sm:text-[0.9375rem]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="pol-reviewer"
                className="field-label text-[0.875rem]"
              >
                Peninjau Psikolog / Konselor
              </label>
              <input
                id="pol-reviewer"
                type="text"
                value={reviewerInput}
                onChange={(e) => setReviewerInput(e.target.value)}
                className="field bg-[#FAF8F3] text-base sm:text-[0.9375rem]"
              />
            </div>

            <div>
              <label
                htmlFor="pol-explicit"
                className="field-label text-[0.875rem]"
              >
                Kata Kunci Krisis Eksplisit (1 frasa per baris)
              </label>
              <textarea
                id="pol-explicit"
                rows={4}
                value={explicitText}
                onChange={(e) => setExplicitText(e.target.value)}
                className="field bg-[#FAF8F3] font-mono text-[0.8125rem]"
              />
            </div>

            <div>
              <label
                htmlFor="pol-ambiguous"
                className="field-label text-[0.875rem]"
              >
                Kata Kunci Krisis Ambigu (1 frasa per baris)
              </label>
              <textarea
                id="pol-ambiguous"
                rows={4}
                value={ambiguousText}
                onChange={(e) => setAmbiguousText(e.target.value)}
                className="field bg-[#FAF8F3] font-mono text-[0.8125rem]"
              />
            </div>

            {/* Pustaka Langkah Mandiri Terkurasi (PRD v1.4 F9) */}
            <div className="space-y-2.5 rounded-xl border border-[#2D2A26] bg-[#FAF8F3] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[0.875rem] font-bold text-[#2D2A26]">
                  Pustaka Langkah Mandiri Terkurasi (
                  {policy?.selfCareLibrary.length ?? 0} intervensi aktif)
                </span>
                <span className="chip px-2.5 py-0.5 text-[0.75rem]">
                  F3 &amp; F9
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {policy?.selfCareLibrary.map((step) => (
                  <span
                    key={step.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D2A26]/30 bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#2D2A26]"
                  >
                    <span>
                      {step.judul} ({step.durasi})
                    </span>
                    {(policy?.selfCareLibrary.length ?? 0) > 1 && (
                      <button
                        type="button"
                        aria-label={`Hapus langkah mandiri ${step.judul}`}
                        onClick={() => void handleDeleteSelfCareStep(step.id)}
                        className="ml-1 rounded px-1 text-[0.7rem] font-bold text-[#7D2114] hover:bg-[#F4BCA9]"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>

              <details className="pt-1">
                <summary className="cursor-pointer text-xs font-bold underline underline-offset-4 text-[#1D5564]">
                  + Tambah Intervensi Langkah Mandiri Baru ke Pustaka
                </summary>
                <div className="mt-2.5 space-y-2">
                  <input
                    type="text"
                    value={newStepTitle}
                    onChange={(e) => setNewStepTitle(e.target.value)}
                    placeholder="Judul langkah (misal: Grounding 5-4-3-2-1)"
                    className="field min-h-[40px] bg-[#FFFFFF] text-xs"
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={newStepCategory}
                      onChange={(e) => setNewStepCategory(e.target.value)}
                      placeholder="Kategori"
                      className="field min-h-[40px] bg-[#FFFFFF] text-xs"
                    />
                    <input
                      type="text"
                      value={newStepDuration}
                      onChange={(e) => setNewStepDuration(e.target.value)}
                      placeholder="Durasi (misal: 3 menit)"
                      className="field min-h-[40px] bg-[#FFFFFF] text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={newStepSummary}
                    onChange={(e) => setNewStepSummary(e.target.value)}
                    placeholder="Ringkasan singkat tujuan langkah mandiri"
                    className="field min-h-[40px] bg-[#FFFFFF] text-xs"
                  />
                  <textarea
                    rows={3}
                    value={newStepLines}
                    onChange={(e) => setNewStepLines(e.target.value)}
                    placeholder="Tahapan langkah mandiri (1 langkah per baris)"
                    className="field bg-[#FFFFFF] text-xs"
                  />
                </div>
              </details>
            </div>

            <button
              type="submit"
              disabled={isSavingPolicy}
              className="btn btn-primary w-full"
            >
              {isSavingPolicy && <LoadingSpinner size={18} />}
              <span>Simpan Versi Berkas Kebijakan &amp; Pustaka Mandiri</span>
            </button>

            {policySavedMsg && (
              <div
                role="status"
                className="status-note status-note--success text-[0.875rem]"
              >
                {policySavedMsg}
              </div>
            )}
          </form>
        </section>

        {/* Manajemen Verifikasi Direktori Layanan Bandung */}
        <section
          aria-labelledby="dir-manager-heading"
          className="card-elevated space-y-4 lg:col-span-6"
        >
          <div>
            <h2 id="dir-manager-heading" className="t-h2 font-bold">
              3. Manajemen Direktori Layanan Bandung ({services.length} entri)
            </h2>
            <p className="t-meta mt-0.5">
              Tambah layanan rujukan baru atau perbarui tanggal verifikasi entri
              di Peta Layanan agar tidak melewati ambang batas 90 hari.
            </p>
          </div>

          <details className="rounded-xl border border-[#2D2A26] bg-[#FAF8F3] p-3.5">
            <summary className="cursor-pointer text-[0.875rem] font-bold text-[#2D2A26]">
              + Tambah Entri Layanan Rujukan Baru ke Peta Layanan
            </summary>
            <form onSubmit={handleAddService} className="mt-3 space-y-2.5">
              <input
                type="text"
                required
                value={newSvcName}
                onChange={(e) => setNewSvcName(e.target.value)}
                placeholder="Nama fasilitas / layanan (misal: Puskesmas Kujangsari)"
                className="field min-h-[40px] bg-[#FFFFFF] text-xs"
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <select
                  value={newSvcType}
                  onChange={(e) =>
                    setNewSvcType(
                      e.target.value as
                        | "konselor_kampus"
                        | "puskesmas"
                        | "psikolog"
                        | "layanan_krisis",
                    )
                  }
                  aria-label="Jenis layanan"
                  className="field min-h-[40px] bg-[#FFFFFF] text-xs"
                >
                  <option value="konselor_kampus">Konselor Kampus</option>
                  <option value="puskesmas">Puskesmas (FKTP)</option>
                  <option value="psikolog">Psikolog / RS</option>
                  <option value="layanan_krisis">Layanan Krisis</option>
                </select>
                <select
                  value={newSvcCost}
                  onChange={(e) =>
                    setNewSvcCost(
                      e.target.value as "gratis" | "bpjs" | "berbayar",
                    )
                  }
                  aria-label="Biaya layanan"
                  className="field min-h-[40px] bg-[#FFFFFF] text-xs"
                >
                  <option value="gratis">Gratis</option>
                  <option value="bpjs">BPJS Kesehatan</option>
                  <option value="berbayar">Berbayar</option>
                </select>
                <select
                  value={newSvcMode}
                  onChange={(e) =>
                    setNewSvcMode(
                      e.target.value as "daring" | "luring" | "keduanya",
                    )
                  }
                  aria-label="Mode layanan"
                  className="field min-h-[40px] bg-[#FFFFFF] text-xs"
                >
                  <option value="luring">Tatap Muka</option>
                  <option value="daring">Daring</option>
                  <option value="keduanya">Daring &amp; Tatap Muka</option>
                </select>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={newSvcAddress}
                  onChange={(e) => setNewSvcAddress(e.target.value)}
                  placeholder="Alamat lengkap layanan"
                  className="field min-h-[40px] bg-[#FFFFFF] text-xs"
                />
                <input
                  type="text"
                  value={newSvcCity}
                  onChange={(e) => setNewSvcCity(e.target.value)}
                  placeholder="Kota / Kabupaten"
                  className="field min-h-[40px] bg-[#FFFFFF] text-xs"
                />
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={newSvcPhone}
                  onChange={(e) => setNewSvcPhone(e.target.value)}
                  placeholder="Telepon / WhatsApp (opsional)"
                  className="field min-h-[40px] bg-[#FFFFFF] text-xs"
                />
                <input
                  type="text"
                  value={newSvcHours}
                  onChange={(e) => setNewSvcHours(e.target.value)}
                  placeholder="Jam operasional"
                  className="field min-h-[40px] bg-[#FFFFFF] text-xs"
                />
              </div>
              <input
                type="text"
                value={newSvcNotes}
                onChange={(e) => setNewSvcNotes(e.target.value)}
                placeholder="Catatan prosedur akses / rujukan BPJS"
                className="field min-h-[40px] bg-[#FFFFFF] text-xs"
              />
              <input
                type="text"
                value={newSvcSource}
                onChange={(e) => setNewSvcSource(e.target.value)}
                placeholder="Sumber verifikasi"
                className="field min-h-[40px] bg-[#FFFFFF] text-xs"
              />
              <button
                type="submit"
                disabled={isAddingService}
                className="btn btn-secondary btn-sm w-full bg-[#BCE3C5] text-xs"
              >
                {isAddingService && <LoadingSpinner size={14} />}
                <span>Simpan Entri Layanan Baru</span>
              </button>
            </form>
          </details>

          {serviceAddedMsg && (
            <div
              role="status"
              className="status-note status-note--success text-xs"
            >
              {serviceAddedMsg}
            </div>
          )}

          <div className="max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
            {services.map((svc) => (
              <div
                key={svc.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2D2A26] bg-[#FAF8F3] p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[0.875rem] font-bold text-[#2D2A26]">
                    {svc.nama}
                  </p>
                  <p className="text-[0.75rem] text-[#5C564E]">
                    {svc.kota} • Terakhir dicek:{" "}
                    <strong>{svc.tanggal_verifikasi}</strong>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={verifyingServiceId === svc.id}
                    onClick={() => void handleVerifyServiceToday(svc.id)}
                    className="btn btn-secondary btn-sm bg-[#FFFFFF] text-[0.75rem]"
                  >
                    {verifyingServiceId === svc.id
                      ? "Memperbarui..."
                      : "Verifikasi Hari Ini"}
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus layanan ${svc.nama}`}
                    onClick={() => void handleDeleteService(svc.id)}
                    className="btn btn-secondary btn-sm bg-[#F4BCA9] px-2.5 text-[0.75rem]"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

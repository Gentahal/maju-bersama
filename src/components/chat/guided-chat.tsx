"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useSessionStore } from "@/store/session-store";
import { detectCrisisSignals } from "@/lib/safety/crisis-detector";
import { TriageResultSchema } from "@/lib/schemas/triage";
import { StorySheetSchema } from "@/lib/schemas/story";
import { DepthIndicator } from "./depth-indicator";
import { SelfCarePanel } from "./self-care-panel";
import { StoryReview } from "./story-review";
import { CrisisBanner } from "../safety/crisis-banner";

const MAX_USER_TURNS = 12;

export function GuidedChat() {
  const hasConsented = useSessionStore((s) => s.hasConsented);
  const stage = useSessionStore((s) => s.stage);
  const messages = useSessionStore((s) => s.messages);
  const depthStep = useSessionStore((s) => s.depthStep);
  const sessionToken = useSessionStore((s) => s.sessionToken);
  const triageResult = useSessionStore((s) => s.triageResult);

  const setStage = useSessionStore((s) => s.setStage);
  const addMessage = useSessionStore((s) => s.addMessage);
  const updateLastAssistantMessage = useSessionStore(
    (s) => s.updateLastAssistantMessage,
  );
  const setCrisisSignal = useSessionStore((s) => s.setCrisisSignal);
  const setTriageResult = useSessionStore((s) => s.setTriageResult);
  const setStorySheet = useSessionStore((s) => s.setStorySheet);
  const clearAllData = useSessionStore((s) => s.clearAllData);

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedInput, setLastFailedInput] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const userTurnCount = messages.filter((m) => m.role === "user").length;
  const reachedTurnLimit = userTurnCount >= MAX_USER_TURNS;

  if (!hasConsented) {
    return (
      <section className="glass-card rounded-3xl border border-amber-300/30 bg-[#0d1e30]/90 p-6 sm:p-8">
        <h1
          id="konten-utama"
          tabIndex={-1}
          className="text-2xl font-bold text-slate-50"
        >
          Persetujuan diperlukan sebelum memulai cerita
        </h1>
        <p className="mt-2 max-w-[65ch] text-base text-slate-200">
          Untuk menjaga keamanan dan transparansi penggunaan AI serta batas usia
          18+, silakan baca ringkasan singkat dan centang persetujuan terlebih
          dahulu di halaman Beranda.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-[#f59e0b] px-5 py-2.5 text-sm font-bold text-[#07131f] hover:bg-[#fbbf24]"
          >
            Ke Beranda &amp; Persetujuan
          </Link>
          <Link
            href="/layanan"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-sky-300/40 px-5 py-2.5 text-sm font-semibold text-sky-200 hover:bg-slate-800"
          >
            Langsung Buka Peta Layanan
          </Link>
        </div>
      </section>
    );
  }

  const sendMessage = async (textToSend: string, reuseLastUser = false) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isStreaming || isAnalyzing || reachedTurnLimit) return;

    setErrorMessage(null);
    setLastFailedInput(null);

    // Client-side immediate deterministic safety check (PRD 7.1)
    const clientCrisisCheck = detectCrisisSignals(trimmed);
    if (clientCrisisCheck.signal === "explicit") {
      if (!reuseLastUser) {
        addMessage({
          id: `user-${Date.now()}`,
          role: "user",
          content: trimmed,
        });
      }
      setInput("");
      setCrisisSignal("explicit");
      return;
    }

    if (clientCrisisCheck.signal === "ambiguous") {
      setCrisisSignal("ambiguous");
    }

    const updatedHistory = reuseLastUser
      ? messages
      : [
          ...messages,
          { id: `user-${Date.now()}`, role: "user" as const, content: trimmed },
        ];

    if (!reuseLastUser) {
      addMessage(updatedHistory[updatedHistory.length - 1]);
      setInput("");
    }

    setIsStreaming(true);

    try {
      const response = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedHistory,
          sessionToken,
        }),
      });

      if (!response.ok || !response.body) {
        let fallbackMsg =
          "Layanan percakapan AI sedang tidak tersedia. Kamu tetap bisa melanjutkan manual atau melihat Peta Layanan.";
        try {
          const errJson = (await response.json()) as { message?: string };
          if (errJson.message) fallbackMsg = errJson.message;
        } catch {
          // keep default message
        }
        setErrorMessage(fallbackMsg);
        setLastFailedInput(trimmed);
        return;
      }

      addMessage({
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: "",
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as {
            type: "delta" | "replace" | "crisis" | "done" | "error";
            text?: string;
            signal?: "none" | "ambiguous" | "explicit";
            message?: string;
          };

          if (event.type === "crisis" && event.signal === "explicit") {
            setCrisisSignal("explicit");
            return;
          }
          if (event.type === "delta" && event.text) {
            accumulated += event.text;
            updateLastAssistantMessage(accumulated);
          }
          if (event.type === "replace" && event.text) {
            accumulated = event.text;
            updateLastAssistantMessage(accumulated);
          }
          if (event.type === "done" && event.signal === "ambiguous") {
            setCrisisSignal("ambiguous");
          }
          if (event.type === "error") {
            setErrorMessage(
              event.message ??
                "Koneksi terputus saat menerima respons. Kamu bisa mencoba lagi.",
            );
          }
        }
      }
    } catch {
      setErrorMessage(
        "Koneksi gagal terhubung. Kamu bisa mencoba lagi atau langsung menyusun Lembar Cerita manual.",
      );
      setLastFailedInput(trimmed);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleFinishSession = async () => {
    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const classifyRes = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, sessionToken }),
      });

      if (!classifyRes.ok) {
        // Graceful fallback to manual StoryReview so user is never trapped
        setStage("review_cerita");
        return;
      }

      const rawClassify: unknown = await classifyRes.json();
      const parsedClassify = TriageResultSchema.safeParse(rawClassify);
      if (!parsedClassify.success) {
        setStage("review_cerita");
        return;
      }

      const result = parsedClassify.data;
      if (result.level === "perlu_dukungan_profesional") {
        await extractAndOpenReview(result);
      } else {
        setTriageResult(result);
      }
    } catch {
      setStage("review_cerita");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const extractAndOpenReview = async (
    resultOverride?: typeof triageResult,
  ) => {
    setIsAnalyzing(true);
    try {
      const extractRes = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, sessionToken }),
      });

      if (extractRes.ok) {
        const data = (await extractRes.json()) as { story?: unknown };
        const parsedStory = StorySheetSchema.safeParse(data.story);
        if (parsedStory.success) {
          setStorySheet(parsedStory.data);
        }
      }
    } finally {
      if (resultOverride) {
        setTriageResult(resultOverride);
      } else {
        setStage("review_cerita");
      }
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Permanent AI Disclosure Badge (PRD F2) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/40 bg-sky-950/80 px-3 py-1 text-xs font-bold text-sky-200">
            Ini AI, bukan konselor
          </span>
          <h1
            id="konten-utama"
            tabIndex={-1}
            className="mt-2 text-2xl font-bold text-slate-50 sm:text-3xl"
          >
            Percakapan Terpandu
          </h1>
        </div>

        {stage === "chat" && (
          <button
            type="button"
            disabled={isStreaming || isAnalyzing}
            onClick={handleFinishSession}
            className="inline-flex min-h-[44px] items-center rounded-xl border border-amber-300/45 bg-amber-400/15 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-400/25 disabled:opacity-50"
          >
            {isAnalyzing ? "Menyiapkan ringkasan..." : "Akhiri sesi"}
          </button>
        )}
      </div>

      <DepthIndicator depthStep={depthStep} />

      <CrisisBanner />

      {stage === "result_ringan" && triageResult && (
        <SelfCarePanel
          triageResult={triageResult}
          onMoveToProfessionalSheet={() => extractAndOpenReview()}
          onResetChat={clearAllData}
        />
      )}

      {stage === "review_cerita" && <StoryReview />}

      {stage === "krisis" && (
        <section className="rounded-3xl border border-rose-300/45 bg-rose-950/35 p-6 text-slate-100">
          <h2 className="text-xl font-bold text-rose-100">
            Utamakan keselamatanmu terlebih dahulu
          </h2>
          <p className="mt-2 max-w-[65ch] text-base text-slate-200">
            Kami mendeteksi ungkapan yang perlu perhatian segera. Silakan
            hubungi <strong>119 ekstensi 8 (Healing119.id)</strong> atau
            layanan darurat di panel <strong>Butuh bantuan sekarang?</strong>.
            Bila kamu sudah merasa cukup aman untuk menyiapkan catatan atau
            mencari layanan tatap muka, tombol di bawah tetap tersedia.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => extractAndOpenReview()}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-sky-300/40 bg-slate-900/80 px-4 py-2 text-sm font-semibold text-sky-200 hover:bg-slate-800"
            >
              Lanjut ke Lembar Cerita (PDF)
            </button>
            <Link
              href="/layanan?kebutuhan=butuh_segera"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-[#f59e0b] px-4 py-2 text-sm font-bold text-[#07131f] hover:bg-[#fbbf24]"
            >
              Buka Peta Layanan
            </Link>
          </div>
        </section>
      )}

      {stage === "chat" && (
        <section
          aria-label="Ruang percakapan terpandu"
          className="glass-card flex flex-col gap-4 rounded-3xl border border-sky-200/20 bg-[#0d1e30]/85 p-4 sm:p-6"
        >
          <div
            role="log"
            aria-live="polite"
            className="flex max-h-[55dvh] flex-col gap-3 overflow-y-auto pr-1"
          >
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id ?? `msg-${idx}`}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-base sm:max-w-[75%] ${
                      isUser
                        ? "bg-amber-400/18 text-slate-50 border border-amber-300/35"
                        : "bg-slate-900/85 text-slate-100 border border-sky-200/20"
                    }`}
                  >
                    <p className="mb-1 text-xs font-semibold text-slate-300">
                      {isUser ? "Kamu" : "Pendengar AI"}
                    </p>
                    <p className="whitespace-pre-wrap">
                      {msg.content || (isStreaming ? "Sedang mengetik..." : "")}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-2xl border border-amber-300/40 bg-amber-950/35 p-4 text-sm text-amber-100"
            >
              <p>{errorMessage}</p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {lastFailedInput && (
                  <button
                    type="button"
                    onClick={() => sendMessage(lastFailedInput, true)}
                    className="inline-flex min-h-[44px] items-center rounded-xl bg-[#f59e0b] px-4 py-2 text-xs font-bold text-[#07131f] hover:bg-[#fbbf24]"
                  >
                    Coba lagi
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStage("review_cerita")}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-sky-300/40 bg-slate-900/80 px-4 py-2 text-xs font-semibold text-sky-200 hover:bg-slate-800"
                >
                  Isi Lembar Cerita Manual
                </button>
                <Link
                  href="/layanan"
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-500 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  Buka Peta Layanan
                </Link>
              </div>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="space-y-3 border-t border-slate-700/80 pt-4"
          >
            <div className="flex items-center justify-between text-xs text-slate-300">
              <label htmlFor="chat-input" className="font-medium">
                Ceritakan secukupnya (tanpa nama asli atau NIM)
              </label>
              <span>
                Pesan: {userTurnCount} / {MAX_USER_TURNS}
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <textarea
                ref={inputRef}
                id="chat-input"
                rows={2}
                value={input}
                disabled={isStreaming || isAnalyzing || reachedTurnLimit}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage(input);
                  }
                }}
                placeholder={
                  reachedTurnLimit
                    ? "Batas pesan sesi tercapai — tekan 'Akhiri sesi' untuk melihat langkah berikutnya."
                    : "Tulis apa yang sedang kamu rasakan..."
                }
                className="min-h-[52px] flex-1 rounded-2xl border border-slate-600 bg-[#07131f] px-4 py-3 text-base text-slate-100 placeholder:text-slate-400 disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={
                  !input.trim() || isStreaming || isAnalyzing || reachedTurnLimit
                }
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-2xl bg-[#f59e0b] px-6 py-3 text-sm font-bold text-[#07131f] hover:bg-[#fbbf24] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
              >
                {isStreaming ? "Mengirim..." : "Kirim"}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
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
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedInput, setLastFailedInput] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const userTurnCount = messages.filter((m) => m.role === "user").length;
  const reachedTurnLimit = userTurnCount >= MAX_USER_TURNS;

  // textarea tumbuh otomatis sampai 5 baris (DESIGN 9.3)
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    const line = 24;
    el.style.height = `${Math.min(el.scrollHeight, line * 5 + 24)}px`;
  }, [input]);

  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  if (!hasConsented) {
    return (
      <div className="stack-6">
        <h1 id="konten-utama" tabIndex={-1} className="t-h1 prose-measure">
          Persetujuan dulu, sebelum cerita
        </h1>
        <p
          className="t-body prose-measure"
          style={{ color: "var(--text-secondary)" }}
        >
          Supaya jelas apa yang terjadi dengan tulisanmu, baca ringkasannya dan
          centang dua hal di beranda.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/" className="btn btn-primary">
            Buka beranda
          </Link>
          <Link href="/layanan" className="btn btn-secondary">
            Lihat layanan
          </Link>
        </div>
      </div>
    );
  }

  const sendMessage = async (textToSend: string, reuseLastUser = false) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isStreaming || isAnalyzing || reachedTurnLimit) return;

    setErrorMessage(null);
    setLastFailedInput(null);

    // Pemeriksaan keselamatan deterministik di klien (PRD 7.1)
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
        body: JSON.stringify({ messages: updatedHistory, sessionToken }),
      });

      if (!response.ok || !response.body) {
        let fallbackMsg =
          "Koneksi ke AI terputus. Coba lagi, atau buka daftar layanan dan bantuan sekarang.";
        try {
          const errJson = (await response.json()) as { message?: string };
          if (errJson.message) fallbackMsg = errJson.message;
        } catch {
          // biarkan pesan bawaan
        }
        setErrorMessage(fallbackMsg);
        setLastFailedInput(trimmed);
        return;
      }

      addMessage({ id: `ai-${Date.now()}`, role: "assistant", content: "" });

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
                "Koneksi terputus saat menerima balasan. Kamu bisa mencoba lagi.",
            );
          }
        }
      }
    } catch {
      setErrorMessage(
        "Koneksi ke AI terputus. Coba lagi, atau buka daftar layanan dan bantuan sekarang.",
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

  const extractAndOpenReview = async (resultOverride?: typeof triageResult) => {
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

  if (stage === "krisis") {
    return (
      <div className="stack-6 mx-auto max-w-[560px] text-center">
        <h1 id="konten-utama" tabIndex={-1} className="t-h1">
          Kamu tidak harus melewati ini sendirian.
        </h1>
        <p className="t-body-lg" style={{ color: "var(--text-secondary)" }}>
          Ada orang terlatih yang bisa diajak bicara sekarang. Hubungi Healing119
          atau orang terdekat. Jika kamu dalam bahaya langsung, hubungi layanan
          gawat darurat setempat.
        </p>
        <div className="flex flex-col items-stretch gap-3 sm:items-center">
          <a href="tel:119" className="btn btn-help">
            Telepon Healing119 (119 ekstensi 8)
          </a>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="btn btn-secondary"
          >
            Lihat semua kontak bantuan
          </button>
          <button
            type="button"
            onClick={() => setStage("chat")}
            className="btn-text mx-auto"
          >
            Kembali ke percakapan
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="stack-6">
      {stage === "chat" && <DepthIndicator />}

      <CrisisBanner />

      {stage === "result_ringan" && triageResult && (
        <SelfCarePanel
          triageResult={triageResult}
          onMoveToProfessionalSheet={() => extractAndOpenReview()}
          onResetChat={clearAllData}
        />
      )}

      {stage === "review_cerita" && <StoryReview />}

      {stage === "chat" && (
        <section
          aria-labelledby="percakapan-title"
          className="flex flex-col gap-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 id="percakapan-title" tabIndex={-1} className="t-h2">
                Percakapan
              </h1>
              <span className="chip chip-ai mt-2 md:hidden">
                Ini AI, bukan konselor
              </span>
            </div>
          </div>

          <div
            ref={logRef}
            role="log"
            aria-live="polite"
            aria-busy={isStreaming}
            className="flex max-h-[58dvh] flex-col gap-4 overflow-y-auto pr-1"
          >
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              const isLast = idx === messages.length - 1;
              const emptyStreaming =
                !isUser && !msg.content && isStreaming && isLast;

              return (
                <div
                  key={msg.id ?? `msg-${idx}`}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {emptyStreaming ? (
                    <div className="bubble bubble-ai">
                      <span className="typing" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                      <span className="visually-hidden">AI sedang menulis</span>
                    </div>
                  ) : (
                    <div
                      className={`bubble ${isUser ? "bubble-user" : "bubble-ai"}`}
                    >
                      {msg.content}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="status-note"
              style={{ borderColor: "rgba(255,180,168,0.5)" }}
            >
              <p className="t-body" style={{ color: "var(--danger)" }}>
                {errorMessage}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {lastFailedInput && (
                  <button
                    type="button"
                    onClick={() => sendMessage(lastFailedInput, true)}
                    className="btn btn-secondary btn-sm"
                  >
                    Coba lagi
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStage("review_cerita")}
                  className="btn btn-secondary btn-sm"
                >
                  Isi lembar sendiri
                </button>
                <Link href="/layanan" className="btn btn-secondary btn-sm">
                  Lihat layanan
                </Link>
              </div>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="stack-4"
            style={{ borderTop: "1px solid var(--line)", paddingTop: "1rem" }}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label htmlFor="chat-input" className="field-label mb-0">
                Apa yang sedang kamu rasakan
              </label>
              <span className="t-meta tnum">
                Pesan {userTurnCount} dari sekitar {MAX_USER_TURNS}
              </span>
            </div>

            <div className="flex items-end gap-3">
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
                aria-describedby="chat-hint"
                placeholder={
                  reachedTurnLimit
                    ? "Batas pesan sesi tercapai."
                    : "Tulis di sini, secukupnya."
                }
                className="field flex-1"
              />
              <button
                type="submit"
                disabled={
                  !input.trim() || isStreaming || isAnalyzing || reachedTurnLimit
                }
                aria-label="Kirim pesan"
                className="btn btn-primary shrink-0"
                style={{ width: 48, padding: 0 }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 12h14" />
                  <path d="M12 5.5 18.5 12 12 18.5" />
                </svg>
              </button>
            </div>

            <p id="chat-hint" className="t-meta">
              Enter untuk mengirim, Shift+Enter untuk baris baru. Jangan tulis
              nama asli atau NIM.
            </p>
          </form>

          <button
            type="button"
            disabled={isStreaming || isAnalyzing}
            onClick={handleFinishSession}
            className="btn-text self-start"
          >
            {isAnalyzing ? "Menyiapkan ringkasan..." : "Akhiri sesi"}
          </button>
        </section>
      )}
    </div>
  );
}

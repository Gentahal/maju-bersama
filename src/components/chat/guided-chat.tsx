"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSessionStore } from "@/store/session-store";
import { detectCrisisSignals } from "@/lib/safety/crisis-detector";
import type { ChatMessage, SessionChatMessage } from "@/lib/schemas/chat";
import { useVoiceRecorder } from "@/lib/audio/use-voice-recorder";
import { toApiChatMessages } from "@/lib/audio/voice-note";
import { TriageResultSchema } from "@/lib/schemas/triage";
import {
  DEFAULT_STORY_SHEET,
  StorySheetSchema,
  type StorySheet,
} from "@/lib/schemas/story";
import { DepthIndicator } from "./depth-indicator";
import { SelfCarePanel } from "./self-care-panel";
import { ProfessionalResultPanel } from "./professional-result-panel";
import { StoryReview } from "./story-review";
import {
  VoiceBubbleContent,
  VoiceDraftPreview,
  VoiceRecordButton,
  VoiceRecordingBanner,
} from "./voice-note-ui";
import { CrisisBanner } from "../safety/crisis-banner";

const MAX_USER_TURNS = 12;

function buildClientFallbackSheet(messages: ReadonlyArray<ChatMessage>): StorySheet {
  const userText = messages
    .filter((m) => m.role === "user")
    .map((m) => m.content.trim())
    .filter(Boolean)
    .join(" ");

  return {
    ...DEFAULT_STORY_SHEET,
    perasaan: userText.slice(0, 1000),
    kalimat_pembuka:
      "Aku bingung mulai dari mana, tapi ada beberapa hal yang sedang membebaniku belakangan ini.",
  };
}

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
  const setManualFallbackNotice = useSessionStore(
    (s) => s.setManualFallbackNotice,
  );
  const clearAllData = useSessionStore((s) => s.clearAllData);
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcriptRequiredError, setTranscriptRequiredError] = useState(false);
  const [lastFailedInput, setLastFailedInput] = useState<string | null>(null);
  const [viewportLogHeight, setViewportLogHeight] = useState<number | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const lastCompositionEndRef = useRef<number | null>(null);
  const prevStageRef = useRef(stage);

  const handleTranscriptReady = useCallback(() => {
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  const voice = useVoiceRecorder({
    input,
    onInputChange: (next) => {
      setInput(next);
      if (next.trim()) {
        setTranscriptRequiredError(false);
      }
    },
    onTranscriptReady: handleTranscriptReady,
  });

  const userTurnCount = messages.filter((m) => m.role === "user").length;
  const reachedTurnLimit = userTurnCount >= MAX_USER_TURNS;
  const canSend =
    Boolean(input.trim()) &&
    !voice.isRecording &&
    !isStreaming &&
    !isAnalyzing &&
    !reachedTurnLimit;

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

  // Menjaga kolom ketik dan header tetap terlihat saat keyboard layar muncul (DESIGN 12)
  useEffect(() => {
    if (stage !== "chat") return;
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!vv) return;

    const handleViewportChange = () => {
      const nextHeight = Math.max(180, Math.floor(vv.height * 0.44));
      setViewportLogHeight(nextHeight);
      if (logRef.current) {
        logRef.current.scrollTop = logRef.current.scrollHeight;
      }
    };

    handleViewportChange();
    vv.addEventListener("resize", handleViewportChange);
    return () => {
      vv.removeEventListener("resize", handleViewportChange);
      setViewportLogHeight(null);
    };
  }, [stage]);

  // Pindahkan fokus ke heading utama layar baru saat berpindah tahap
  useEffect(() => {
    if (prevStageRef.current !== stage) {
      prevStageRef.current = stage;
      requestAnimationFrame(() => {
        document.getElementById("konten-utama")?.focus();
      });
    }
  }, [stage]);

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
    if (!trimmed || voice.isRecording || isStreaming || isAnalyzing || reachedTurnLimit) {
      return;
    }

    setErrorMessage(null);
    setTranscriptRequiredError(false);
    setLastFailedInput(null);

    const attachedVoiceNote = reuseLastUser ? null : voice.detachDraftForSend();
    const newUserMessage: SessionChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      ...(attachedVoiceNote ? { voiceNote: attachedVoiceNote } : {}),
    };

    // Pemeriksaan keselamatan deterministik di klien (PRD 7.1)
    const clientCrisisCheck = detectCrisisSignals(trimmed);
    if (clientCrisisCheck.signal === "explicit") {
      if (!reuseLastUser) {
        addMessage(newUserMessage);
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
      : [...messages, newUserMessage];

    if (!reuseLastUser) {
      addMessage(newUserMessage);
      setInput("");
    }

    setIsStreaming(true);

    try {
      const response = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: toApiChatMessages(updatedHistory),
          sessionToken,
        }),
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

  const extractAndOpenReview = async (forceFallbackNotice = false) => {
    setIsAnalyzing(true);
    let usedFallback = forceFallbackNotice;

    try {
      const extractRes = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: toApiChatMessages(messages),
          sessionToken,
        }),
      });

      if (extractRes.ok) {
        const data = (await extractRes.json()) as {
          story?: unknown;
          fallback?: boolean;
        };
        const parsedStory = StorySheetSchema.safeParse(data.story);
        if (parsedStory.success) {
          setStorySheet(parsedStory.data);
          if (data.fallback) usedFallback = true;
        } else {
          setStorySheet(buildClientFallbackSheet(messages));
          usedFallback = true;
        }
      } else {
        setStorySheet(buildClientFallbackSheet(messages));
        usedFallback = true;
      }
    } catch {
      setStorySheet(buildClientFallbackSheet(messages));
      usedFallback = true;
    } finally {
      setManualFallbackNotice(usedFallback);
      setStage("review_cerita");
      setIsAnalyzing(false);
    }
  };

  const handleFinishSession = async () => {
    if (isStreaming || isAnalyzing) return;
    if (voice.isRecording) {
      voice.cancelRecording();
    }

    if (userTurnCount === 0) {
      setManualFallbackNotice(false);
      setStorySheet({ ...DEFAULT_STORY_SHEET });
      setStage("review_cerita");
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const classifyRes = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: toApiChatMessages(messages),
          sessionToken,
        }),
      });

      if (!classifyRes.ok) {
        await extractAndOpenReview(true);
        return;
      }

      const rawClassify: unknown = await classifyRes.json();
      const parsedClassify = TriageResultSchema.safeParse(rawClassify);
      if (!parsedClassify.success) {
        await extractAndOpenReview(true);
        return;
      }

      setManualFallbackNotice(false);
      setTriageResult(parsedClassify.data);
    } catch {
      await extractAndOpenReview(true);
    } finally {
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
          <Link
            href="/layanan?kebutuhan=butuh_segera"
            className="btn btn-secondary"
          >
            Buka Peta Layanan
          </Link>
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => void extractAndOpenReview()}
            className="btn-text mx-auto"
          >
            {isAnalyzing
              ? "Menyiapkan lembar cerita..."
              : "Siapkan lembar cerita setelah siap"}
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
          onMoveToProfessionalSheet={() => void extractAndOpenReview()}
          onResetChat={clearAllData}
        />
      )}

      {stage === "result_profesional" && triageResult && (
        <ProfessionalResultPanel
          triageResult={triageResult}
          isPreparing={isAnalyzing}
          onPrepareStorySheet={() => void extractAndOpenReview()}
          onBackToChat={() => setStage("chat")}
          onResetChat={clearAllData}
        />
      )}

      {stage === "review_cerita" && <StoryReview />}

      {stage === "chat" && (
        <section
          aria-labelledby="konten-utama"
          className="flex flex-col gap-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 id="konten-utama" tabIndex={-1} className="t-h2">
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
            style={
              viewportLogHeight
                ? { maxHeight: `${viewportLogHeight}px` }
                : undefined
            }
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
                      <span className="typing-text">AI sedang menulis</span>
                    </div>
                  ) : (
                    <div
                      className={`bubble ${isUser ? "bubble-user" : "bubble-ai"}`}
                    >
                      {isUser && msg.voiceNote ? (
                        <VoiceBubbleContent
                          voiceNote={msg.voiceNote}
                          content={msg.content}
                        />
                      ) : (
                        msg.content
                      )}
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
                  onClick={() => {
                    setStorySheet(buildClientFallbackSheet(messages));
                    setManualFallbackNotice(true);
                    setStage("review_cerita");
                  }}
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
            ref={formRef}
            onSubmit={(e) => {
              e.preventDefault();
              if (
                voice.draft &&
                !input.trim() &&
                !voice.isRecording &&
                !isStreaming &&
                !isAnalyzing &&
                !reachedTurnLimit
              ) {
                setTranscriptRequiredError(true);
                inputRef.current?.focus();
                return;
              }
              if (!canSend) return;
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

            {voice.isRecording && (
              <VoiceRecordingBanner
                elapsedSec={voice.elapsedSec}
                levels={voice.levels}
                onStop={voice.stopRecording}
                onCancel={voice.cancelRecording}
              />
            )}

            {!voice.isRecording && voice.draft && (
              <VoiceDraftPreview
                draft={voice.draft}
                hasTranscript={Boolean(input.trim())}
                speechSupported={voice.speechSupported}
                onRemove={() => {
                  voice.clearDraft(true);
                  setTranscriptRequiredError(false);
                }}
              />
            )}

            {voice.voiceError && (
              <div
                role="alert"
                className="status-note"
                style={{ borderColor: "rgba(255,180,168,0.5)" }}
              >
                <p className="t-body" style={{ color: "var(--danger)" }}>
                  {voice.voiceError}
                </p>
              </div>
            )}

            <p role="status" className="visually-hidden">
              {voice.statusMessage ?? ""}
            </p>

            {transcriptRequiredError && (
              <p
                id="chat-transcript-error"
                role="alert"
                className="t-meta"
                style={{ color: "var(--danger)" }}
              >
                Ketik ringkas isi rekaman suaramu di kotak di bawah supaya bisa
                diproses AI.
              </p>
            )}

            <div className="flex items-end gap-2 sm:gap-3">
              <textarea
                ref={inputRef}
                id="chat-input"
                rows={2}
                value={input}
                readOnly={voice.isRecording}
                disabled={isStreaming || isAnalyzing || reachedTurnLimit}
                aria-invalid={transcriptRequiredError || undefined}
                onCompositionEnd={(e) => {
                  lastCompositionEndRef.current = e.timeStamp;
                }}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (e.target.value.trim()) {
                    setTranscriptRequiredError(false);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (
                      e.nativeEvent.isComposing ||
                      (lastCompositionEndRef.current !== null &&
                        Math.abs(e.timeStamp - lastCompositionEndRef.current) <
                          50)
                    ) {
                      return;
                    }
                    formRef.current?.requestSubmit();
                  }
                }}
                aria-describedby={
                  transcriptRequiredError
                    ? "chat-transcript-error chat-hint"
                    : "chat-hint"
                }
                placeholder={
                  reachedTurnLimit
                    ? "Batas pesan sesi tercapai."
                    : voice.isRecording
                      ? "Sedang mendengarkan suaramu..."
                      : "Tulis di sini atau rekam pesan suara."
                }
                className="field min-w-0 flex-1"
              />
              <VoiceRecordButton
                isRecording={voice.isRecording}
                disabled={
                  !voice.isRecording &&
                  (isStreaming || isAnalyzing || reachedTurnLimit)
                }
                onToggle={() => {
                  if (voice.isRecording) {
                    voice.stopRecording();
                  } else {
                    void voice.startRecording();
                  }
                }}
              />
              <button
                type="submit"
                aria-disabled={!canSend}
                aria-label="Kirim pesan"
                title="Kirim pesan"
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
              Enter untuk mengirim, Shift+Enter untuk baris baru, atau tekan
              tombol mikrofon untuk pesan suara. Jangan tulis nama asli atau NIM.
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

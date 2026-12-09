"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSessionStore } from "@/store/session-store";
import { detectCrisisSignals } from "@/lib/safety/crisis-detector";
import { detectViolenceSignal } from "@/lib/ai/domain-knowledge";
import { ViolenceSafetyCard } from "@/components/safety/violence-safety-card";
import { SupportNeedPicker } from "./support-need-picker";
import { SupportModeSwitch } from "./support-mode-switch";
import { resolveEffectiveNeed } from "@/lib/ai/support-intent";
import { TopicPicker } from "./topic-picker";
import { getStoryTopic, resolveConversationTopics } from "@/lib/ai/story-topics";
import { TopicShiftHint } from "./topic-shift-hint";
import type {
  ChatMessage,
  SessionChatMessage,
  VoiceNoteAttachment,
} from "@/lib/schemas/chat";
import { useVoiceRecorder } from "@/lib/audio/use-voice-recorder";
import { toApiChatMessages } from "@/lib/audio/voice-note";
import { TriageResultSchema } from "@/lib/schemas/triage";
import {
  DEFAULT_STORY_SHEET,
  StorySheetSchema,
  type StorySheet,
} from "@/lib/schemas/story";
import { DepthIndicator } from "./depth-indicator";
// Layar hasil dan tinjauan cerita baru dibutuhkan di akhir sesi: dimuat terpisah agar /cerita cepat terbuka.
const SelfCarePanel = dynamic(() =>
  import("./self-care-panel").then((m) => m.SelfCarePanel),
);
const ProfessionalResultPanel = dynamic(() =>
  import("./professional-result-panel").then((m) => m.ProfessionalResultPanel),
);
const StoryReview = dynamic(() => import("./story-review").then((m) => m.StoryReview));
import {
  VoiceBubbleContent,
  VoiceDraftPreview,
  VoiceRecordButton,
  VoiceRecordingBanner,
} from "./voice-note-ui";
import { CrisisBanner } from "../safety/crisis-banner";
import {
  LoadingSpinner,
  LoadingStatusCard,
} from "../ui/loading-indicator";
import {
  inferLiraEmotionFromText,
  inferRealtimeUserMood,
  LiraMascot,
  type LiraEmotionState,
} from "../mascot/lira-mascot";
import { LiraLiveStage } from "./lira-live-stage";
import { fetchConversation, saveConversationRequest } from "@/lib/hooks/use-conversations";
import { ChatModeSwitch, type ChatMode } from "./chat-mode-switch";
import { useLiraVoice } from "@/lib/audio/lira-voice";
import {
  resumeFollowUpFromLink,
  scheduleFollowUpIfEnabled,
} from "@/lib/reminders/client";

const _UNLIMITED_TURNS = true;
void _UNLIMITED_TURNS;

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
  const connectedUserForGate = useSessionStore((s) => s.connectedUser);
  const stage = useSessionStore((s) => s.stage);
  const messages = useSessionStore((s) => s.messages);
  const sessionToken = useSessionStore((s) => s.sessionToken);
  const triageResult = useSessionStore((s) => s.triageResult);
  const supportNeed = useSessionStore((s) => s.supportNeed);
  const selectedTopics = useSessionStore((s) => s.selectedTopics);
  const setSelectedTopics = useSessionStore((s) => s.setSelectedTopics);
  const setSupportNeed = useSessionStore((s) => s.setSupportNeed);
  const announceSupportNeed = useSessionStore((s) => s.announceSupportNeed);
  const autoSwitchSupportNeed = useSessionStore((s) => s.autoSwitchSupportNeed);
  const needAutoSwitchedFrom = useSessionStore((s) => s.needAutoSwitchedFrom);
  const choiceBubbles = useSessionStore((s) => s.choiceBubbles);
  const followUpActive = useSessionStore((s) => s.followUpActive);
  const startFollowUpSession = useSessionStore((s) => s.startFollowUpSession);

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
  const resetSession = useSessionStore((s) => s.resetSession);
  const restoreConversation = useSessionStore((s) => s.restoreConversation);
  const conversationId = useSessionStore((s) => s.conversationId);
  const conversationEndedAt = useSessionStore((s) => s.conversationEndedAt);
  const forwardedTicketId = useSessionStore((s) => s.forwardedTicketId);
  const markConversationEnded = useSessionStore((s) => s.markConversationEnded);
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const liraVoice = useLiraVoice();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Umpan balik saat "Selesai" ditekan sebelum bercerita; hilang sendiri begitu pesan pertama terkirim.
  const [emptyStoryHint, setEmptyStoryHint] = useState(false);
  const [transcriptRequiredError, setTranscriptRequiredError] = useState(false);
  const [lastFailedInput, setLastFailedInput] = useState<string | null>(null);
  const [viewportLogHeight, setViewportLogHeight] = useState<number | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const lastCompositionEndRef = useRef<number | null>(null);
  const prevStageRef = useRef(stage);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const sendMessageRef = useRef<
    (
      textToSend: string,
      reuseLastUser?: boolean,
      directVoiceNote?: VoiceNoteAttachment | null,
    ) => Promise<void>
  >(async () => {});

  const handleTranscriptReady = useCallback(() => {
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  const handleVoiceAutoSend = useCallback(
    ({
      text,
      voiceNote,
    }: {
      text: string;
      voiceNote: VoiceNoteAttachment;
    }) => {
      void sendMessageRef.current(text, false, voiceNote);
    },
    [],
  );

  const voice = useVoiceRecorder({
    input,
    onInputChange: (next) => {
      setInput(next);
      if (next.trim()) {
        setTranscriptRequiredError(false);
      }
    },
    onTranscriptReady: handleTranscriptReady,
    onAutoSend: handleVoiceAutoSend,
  });

  const userTurnCount = messages.filter((m) => m.role === "user").length;
  const showEmptyStoryHint = emptyStoryHint && userTurnCount === 0;
  const [needPickerDismissed, setNeedPickerDismissed] = useState(false);
  const [editingTopics, setEditingTopics] = useState(false);
  // Sinyal samar bahwa pengguna mulai mencari jalan keluar: tawarkan bantuan, jangan langsung memberi saran.
  const [solutionOfferOpen, setSolutionOfferOpen] = useState(false);
  // Hanya berlaku di layar kecil: null = belum memilih, "vn" = suara, "text" = ketik.
  const [chatMode, setChatMode] = useState<ChatMode | null>(null);
  const showTopicPicker = selectedTopics.length === 0 || editingTopics;
  const [dismissedTopicSuggestion, setDismissedTopicSuggestion] = useState<
    string | null
  >(null);
  const topicResolution = resolveConversationTopics(
    messages.filter((m) => m.role === "user").map((m) => m.content),
    selectedTopics,
  );
  const topicSuggestion =
    !showTopicPicker &&
    topicResolution.topicMismatch &&
    topicResolution.suggestedTopic &&
    topicResolution.suggestedTopic !== dismissedTopicSuggestion
      ? topicResolution.suggestedTopic
      : null;
  const violenceInChat = messages.some(
    (m) => m.role === "user" && detectViolenceSignal(m.content),
  );
  const canSend =
    Boolean(input.trim()) &&
    !voice.isRecording &&
    !isStreaming &&
    !isAnalyzing;

  // Mode voice note (mobile): kolom ketik disembunyikan, kecuali suara belum terbaca dan perlu dilengkapi.
  const vnOnlyMobile =
    chatMode === "vn" && !voice.draft && !transcriptRequiredError;

  // ── Riwayat cerita: simpan otomatis; daftarnya ada di dasbor (/dasbor) ──
  const lastSavedRef = useRef<string>("");

  const buildPayload = useCallback(
    () => ({
      messages: messages
        .filter((m) => m.content.trim())
        .map((m, idx) => ({
          id: (m.id ?? `msg-${idx}`).slice(0, 64),
          role: m.role,
          content: m.content.slice(0, 3000),
        }))
        .slice(-200),
      choiceBubbles: choiceBubbles.slice(-20),
      selectedTopics,
      supportNeed,
      endedAt: conversationEndedAt,
      forwardedTicketId,
    }),
    [
      messages,
      choiceBubbles,
      selectedTopics,
      supportNeed,
      conversationEndedAt,
      forwardedTicketId,
    ],
  );

  // Melihat ringkasan / meninjau lembar cerita = sesi diakhiri. Riwayat jadi tahu mana yang sudah selesai.
  useEffect(() => {
    if (stage === "result_ringan" || stage === "result_profesional" || stage === "review_cerita") {
      markConversationEnded();
    }
  }, [stage, markConversationEnded]);

  // Simpan otomatis sebentar setelah Lira selesai membalas; percakapan baru baru disimpan setelah pengguna bercerita.
  useEffect(() => {
    if (connectedUserForGate?.role !== "STUDENT" || isStreaming || isAnalyzing) return;
    if (!messages.some((m) => m.role === "user" && m.content.trim())) return;
    const payload = buildPayload();
    const signature = `${conversationId}|${JSON.stringify(payload)}`;
    if (signature === lastSavedRef.current) return;
    const timer = window.setTimeout(() => {
      lastSavedRef.current = signature;
      void saveConversationRequest(conversationId, payload);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [
    connectedUserForGate?.role,
    isStreaming,
    isAnalyzing,
    messages,
    conversationId,
    buildPayload,
  ]);

  const resetLocalChatUi = () => {
    setEmptyStoryHint(false);
    setEditingTopics(false);
    setNeedPickerDismissed(false);
    setSolutionOfferOpen(false);
    setDismissedTopicSuggestion(null);
    setInput("");
    setErrorMessage(null);
    setLastFailedInput(null);
    setTranscriptRequiredError(false);
  };

  /**
   * Menjalankan aksi yang menambah balasan Lira (pembuka topik, tanggapan atas pilihan kebutuhan)
   * lalu mengucapkannya otomatis, sama seperti balasan chat biasa. Teks tetap tampil di chat.
   */
  const announceAndSpeak = (action: () => void, emotion: LiraEmotionState) => {
    const before = useSessionStore.getState().messages.length;
    action();
    const after = useSessionStore.getState().messages;
    const newest = after.at(-1);
    if (
      after.length > before &&
      newest?.role === "assistant" &&
      newest.content.trim() &&
      liraVoice.autoSpeakEnabled
    ) {
      liraVoice.speak(newest.content, emotion, newest.id ?? null);
    }
  };

  // Tautan dari dasbor: ?riwayat=<id> membuka percakapan lama, ?baru=1 memulai cerita baru.
  const historyLinkHandledRef = useRef(false);
  useEffect(() => {
    if (connectedUserForGate?.role !== "STUDENT" || historyLinkHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const openId = params.get("riwayat");
    const wantsNew = params.get("baru");
    if (!openId && !wantsNew) return;
    historyLinkHandledRef.current = true;
    window.history.replaceState(null, "", window.location.pathname);

    if (wantsNew) {
      // Ditunda ke microtask agar state tidak diubah sinkron di badan efek.
      void Promise.resolve().then(() => {
        resetSession();
        resetLocalChatUi();
      });
      return;
    }
    void fetchConversation(openId as string).then((detail) => {
      if (!detail) {
        setErrorMessage("Percakapan itu belum bisa dibuka. Coba lagi dari dasbor.");
        return;
      }
      // Isi yang baru dibuka dianggap sudah tersimpan, supaya tidak naik ke urutan teratas tanpa pesan baru.
      lastSavedRef.current = `${detail.id}|${JSON.stringify({
        messages: detail.payload.messages,
        choiceBubbles: detail.payload.choiceBubbles,
        selectedTopics: detail.payload.selectedTopics,
        supportNeed: detail.payload.supportNeed,
        endedAt: detail.payload.endedAt,
        forwardedTicketId: detail.payload.forwardedTicketId,
      })}`;
      restoreConversation(detail.id, detail.payload);
      resetLocalChatUi();
      setChatMode("text");
    });
    // resetLocalChatUi hanya memanggil setter state yang stabil.
  }, [connectedUserForGate?.role, resetSession, restoreConversation]);

  // Halaman bisa dipasang ulang tanpa memuat ulang (navigasi klien). Bebaskan penanda agar tautan
  // ?baru=1 / ?riwayat= berikutnya tidak diabaikan dan chat lama tidak terbawa.
  useEffect(() => {
    return () => {
      historyLinkHandledRef.current = false;
    };
  }, []);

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

  // Menjaga kolom ketik dan header tetap terlihat saat keyboard layar muncul di mobile (DESIGN 12)
  useEffect(() => {
    if (stage !== "chat") return;
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!vv) return;

    const handleViewportChange = () => {
      if (window.innerWidth >= 768) {
        setViewportLogHeight(null);
        return;
      }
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

  const sendMessage = async (
    textToSend: string,
    reuseLastUser = false,
    directVoiceNote: VoiceNoteAttachment | null = null,
  ) => {
    const trimmed = textToSend.trim();
    const blockedByRecording = !directVoiceNote && voice.isRecording;
    if (!trimmed || blockedByRecording || isStreaming || isAnalyzing) {
      return;
    }

    setErrorMessage(null);
    setTranscriptRequiredError(false);
    setLastFailedInput(null);

    const attachedVoiceNote = reuseLastUser
      ? null
      : (directVoiceNote ?? voice.detachDraftForSend());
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

    // Pilihan awal hanya titik mulai: permintaan saran / didengar saja menggeser mode Lira.
    const effective = resolveEffectiveNeed(supportNeed, trimmed);
    if (effective.switched) {
      autoSwitchSupportNeed(effective.need, supportNeed);
      setSolutionOfferOpen(false);
    } else if (effective.intent === "soft" && supportNeed === "didengar") {
      setSolutionOfferOpen(true);
    }

    setIsStreaming(true);

    try {
      const response = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: toApiChatMessages(updatedHistory),
          sessionToken,
          kebutuhan: effective.need,
          topik: selectedTopics,
        }),
      });

      if (!response.ok || !response.body) {
        let fallbackMsg =
          "Lira belum bisa membalas. Coba kirim lagi.";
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

      const aiMessageId = `ai-${Date.now()}`;
      addMessage({ id: aiMessageId, role: "assistant", content: "" });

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
          if (event.type === "done") {
            if (event.signal === "ambiguous") {
              setCrisisSignal("ambiguous");
            }
            // Jangan bicara jika pengguna sudah pindah halaman saat balasan masih mengalir.
            if (
              mountedRef.current &&
              liraVoice.autoSpeakEnabled &&
              accumulated.trim()
            ) {
              const replyEmotion = inferLiraEmotionFromText(
                trimmed,
                "listening",
              );
              liraVoice.speak(accumulated, replyEmotion, aiMessageId);
            }
          }
          if (event.type === "error") {
            setErrorMessage(
              event.message ??
                "Balasan Lira terputus. Coba kirim lagi.",
            );
            // Tampilkan tombol "Coba lagi" juga untuk error yang datang lewat stream
            setLastFailedInput(trimmed);
          }
        }
      }
    } catch {
      setErrorMessage(
        "Lira belum bisa membalas. Coba kirim lagi.",
      );
      setLastFailedInput(trimmed);
    } finally {
      setIsStreaming(false);
    }
  };

  useEffect(() => {
    sendMessageRef.current = sendMessage;
  });

  // Tautan pengingat WhatsApp (?lanjut=...): buka chat yang sudah memahami konteks ceritanya.
  const followUpHandledRef = useRef(false);
  useEffect(() => {
    if (!connectedUserForGate || followUpHandledRef.current) return;
    const token = new URLSearchParams(window.location.search).get("lanjut");
    if (!token) return;
    followUpHandledRef.current = true;
    window.history.replaceState(null, "", window.location.pathname);
    void resumeFollowUpFromLink(token).then((ctx) => {
      if (ctx) startFollowUpSession(ctx);
    });
  }, [connectedUserForGate, startFollowUpSession]);

  // Tanpa mode tamu: halaman ini dilindungi proxy. Sambil menunggu data akun dimuat oleh header,
  // tampilkan status singkat (bukan layar persetujuan tamu seperti sebelumnya).
  if (!connectedUserForGate) {
    return (
      <div className="stack-4 mx-auto w-full max-w-[680px]">
        <LoadingStatusCard title="Menyiapkan ruang ceritamu..." description="Sebentar ya." />
        <p className="t-meta">
          Belum masuk?{" "}
          <Link href="/masuk?next=/cerita" className="link-quiet">
            Masuk
          </Link>{" "}
          atau{" "}
          <Link href="/daftar?next=/cerita" className="link-quiet">
            daftar gratis
          </Link>
          .
        </p>
      </div>
    );
  }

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
          kebutuhan: supportNeed,
          topik: selectedTopics,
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

    // Belum ada cerita: jangan buka ringkasan kosong. Jelaskan dengan ramah dan arahkan langkah berikutnya.
    if (userTurnCount === 0) {
      setEmptyStoryHint(true);
      if (selectedTopics.length > 0 && !editingTopics) inputRef.current?.focus();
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
          kebutuhan: supportNeed,
          topik: selectedTopics,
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
      // Tindak lanjut WhatsApp esok hari (hanya bila pengguna mengaktifkannya; tidak untuk krisis akut).
      if (parsedClassify.data.level !== "krisis_akut") {
        void scheduleFollowUpIfEnabled({
          topics: selectedTopics,
          supportNeed: parsedClassify.data.kebutuhan,
          contextNote: parsedClassify.data.ringkasan_satu_kalimat,
        });
      }
    } catch {
      await extractAndOpenReview(true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (stage === "krisis") {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col justify-center gap-7 py-2 text-center sm:py-6">
        {/* Badge & Maskot Lira Serius (Tanpa Blush/Senyum sesuai Aturan Keselamatan Lira §7) */}
        <div>
          <span
            className="chip chip-success mb-4 px-3.5 py-1 text-[0.75rem]"
            style={{ boxShadow: "1.5px 1.5px 0px #2d2a26" }}
          >
            Bantuan 24 jam · gratis
          </span>

          <div
            className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-3xl p-1.5"
            style={{
              backgroundColor: "var(--bg-light)",
              border: "2px solid var(--border-dark)",
              boxShadow: "var(--shadow-lg)",
            }}
          >
            <LiraMascot state="serious" size={76} />
          </div>

          <h1
            id="konten-utama"
            tabIndex={-1}
            className="t-h1 mb-2 font-bold tracking-tight sm:text-4xl"
          >
            Kamu tidak sendirian.
          </h1>
          <p
            className="t-body-lg mx-auto max-w-xl leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            Bicara langsung dengan petugas terlatih sekarang.
          </p>
        </div>

        {/* Kartu Kontak Krisis Utama Healing119 */}
        <div
          className="space-y-5 rounded-3xl p-6 text-left sm:p-8"
          style={{
            backgroundColor: "var(--surface)",
            border: "2px solid var(--border-dark)",
            boxShadow: "var(--shadow-modal)",
          }}
        >
          <a
            href="tel:119"
            className="btn min-h-[68px] w-full justify-between rounded-2xl p-3.5 text-left sm:p-5"
            style={{
              backgroundColor: "var(--warm-peach)",
              border: "2px solid var(--border-dark)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <span className="flex items-center gap-3 sm:gap-4">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12"
                style={{
                  backgroundColor: "var(--surface)",
                  border: "1.5px solid var(--border-dark)",
                }}
                aria-hidden="true"
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              </span>
              <span>
                <span className="block text-base font-bold leading-tight text-[#2D2A26] sm:text-lg">
                  Telepon Healing119
                </span>
                <span className="mt-1 block text-[0.8125rem] font-semibold text-[#2D2A26]">
                  Tekan 119, lalu pilih 8
                </span>
              </span>
            </span>

            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="hidden shrink-0 min-[400px]:block"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </a>

          <div
            className="grid grid-cols-1 gap-3 pt-3 text-[0.8125rem] sm:grid-cols-2"
            style={{
              borderTop: "1px solid var(--line-soft)",
              color: "var(--text-secondary)",
            }}
          >
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-3"
              style={{
                backgroundColor: "var(--bg-light)",
                border: "1.5px solid var(--border-dark)",
              }}
            >
              <span>Kanal Web Chat Resmi:</span>
              <a
                href="https://healing119.id"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold underline underline-offset-4"
                style={{ color: "var(--text-primary)" }}
              >
                <span>healing119.id</span>
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
            </div>
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-3"
              style={{
                backgroundColor: "var(--bg-light)",
                border: "1.5px solid var(--border-dark)",
              }}
            >
              <span>Layanan Darurat Umum:</span>
              <a
                href="tel:112"
                className="font-bold underline underline-offset-4"
                style={{ color: "var(--text-primary)" }}
              >
                112 (Polisi / Ambulans)
              </a>
            </div>
          </div>
        </div>

        {/* Pendampingan & Tips Penenang */}
        <div
          className="rounded-2xl p-5 text-left text-[0.875rem] leading-relaxed"
          style={{
            backgroundColor: "var(--bg-light)",
            border: "1.5px solid var(--border-dark)",
            color: "var(--text-secondary)",
            boxShadow: "var(--shadow-xs)",
          }}
        >
          <strong className="font-bold text-[#2D2A26]">
            Sambil menunggu:
          </strong>{" "}
          tarik napas pelan dan hubungi orang terdekat untuk menemanimu.
        </div>

        {isAnalyzing && (
          <LoadingStatusCard
            compact
            title="Menyiapkan lembar ceritamu..."
            description="Sebentar ya."
          />
        )}

        {/* Tombol Navigasi Sekunder */}
        <div className="flex flex-col items-center gap-3 pt-1">
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-3">
            <button
              type="button"
              onClick={() => setStage("chat")}
              className="btn btn-secondary min-h-[48px] w-full rounded-xl px-5 sm:w-auto"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>Kembali ke percakapan</span>
            </button>
            <Link
              href="/layanan?kebutuhan=butuh_segera"
              className="btn btn-secondary min-h-[48px] w-full rounded-xl px-5 sm:w-auto"
              style={{ backgroundColor: "var(--bg-light)" }}
            >
              Layanan darurat terdekat
            </Link>
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="btn btn-secondary min-h-[48px] w-full rounded-xl px-5 sm:w-auto"
              style={{ backgroundColor: "var(--bg-light)" }}
            >
              Semua kontak darurat
            </button>
          </div>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => void extractAndOpenReview()}
            className="link-quiet inline-flex items-center gap-2"
          >
            {isAnalyzing && <LoadingSpinner size={16} />}
            <span>
              {isAnalyzing
                ? "Menyiapkan lembar cerita..."
                : "Siapkan lembar cerita"}
            </span>
          </button>
        </div>
      </div>
    );
  }

  const userMessageTexts = messages
    .filter((m) => m.role === "user")
    .map((m) => m.content);

  const activeLiraState: LiraEmotionState =
    isStreaming || isAnalyzing
      ? "thinking"
      : errorMessage
        ? "sorry"
        : inferRealtimeUserMood({
            userMessages: userMessageTexts,
            isRecording: voice.isRecording,
          });

  const handleMascotSpeakToggle = () => {
    if (liraVoice.isSpeaking || liraVoice.isPreparingVoice) {
      liraVoice.stop();
    } else {
      const lastAi = [...messages]
        .reverse()
        .find((m) => m.role === "assistant" && m.content);
      liraVoice.speak(
        lastAi?.content || "Halo, aku Lira! Aku siap mendengarkan ceritamu hari ini.",
        activeLiraState,
        lastAi?.id ?? null,
      );
    }
  };

  return (
    <div
      className={`stack-6 mx-auto w-full ${
        stage === "review_cerita" || stage === "chat"
          ? "max-w-[1140px]"
          : "max-w-[680px]"
      }`}
    >
      {stage === "chat" && <DepthIndicator />}

      <CrisisBanner />

      {stage === "result_ringan" && triageResult && (
        <SelfCarePanel
          triageResult={triageResult}
          isPreparing={isAnalyzing}
          onMoveToProfessionalSheet={() => void extractAndOpenReview()}
          onBackToChat={() => setStage("chat")}
          onResetChat={resetSession}
        />
      )}

      {stage === "result_profesional" && triageResult && (
        <ProfessionalResultPanel
          triageResult={triageResult}
          isPreparing={isAnalyzing}
          onPrepareStorySheet={() => void extractAndOpenReview()}
          onBackToChat={() => setStage("chat")}
          onResetChat={resetSession}
        />
      )}

      {stage === "review_cerita" && <StoryReview />}

      {stage === "chat" && (
        <section aria-labelledby="konten-utama" className="lira-chat-studio">
          {/* Kolom Kiri: Panggung Maskot Real-Time Lira */}
          <LiraLiveStage
            activeState={activeLiraState}
            isTyping={Boolean(input.trim())}
            isStreaming={isStreaming}
            isAnalyzing={isAnalyzing}
            isRecording={voice.isRecording}
            recordingLevels={voice.levels}
            isSpeaking={liraVoice.isSpeaking}
            speakingLevel={liraVoice.speakingLevel}
            isPreparingVoice={liraVoice.isPreparingVoice}
            autoSpeakEnabled={liraVoice.autoSpeakEnabled}
            onToggleAutoSpeak={liraVoice.toggleAutoSpeak}
            onMascotSpeakToggle={handleMascotSpeakToggle}
            onStopSpeaking={liraVoice.stop}
            modeSlot={<ChatModeSwitch mode={chatMode} onChange={setChatMode} />}
          />

          {/* Kolom Kanan: Panel Percakapan Real-Time */}
          <div
            className={`lira-chat-panel ${
              !showTopicPicker && chatMode === null ? "max-md:hidden" : ""
            }`}
          >
            {/* Header Chat Panel */}
            <div
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
              style={{
                backgroundColor: "var(--surface)",
                borderBottom: "1.5px solid var(--border-dark)",
              }}
            >
              <div className="min-w-0">
                <h2
                  className="text-base font-bold text-[#2D2A26] sm:text-lg"
                  style={{ fontFamily: "var(--font-serif-editorial)" }}
                >
                  Ruang cerita
                </h2>
                <p
                  className="text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Lira adalah AI, bukan psikolog.
                </p>
                {selectedTopics.length > 0 && (
                  <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                    Topik:{" "}
                    {selectedTopics
                      .map((id) => getStoryTopic(id)?.label ?? id)
                      .join(", ")}
                    {" · "}
                    <button
                      type="button"
                      className="link-quiet text-xs"
                      disabled={isStreaming || isAnalyzing}
                      onClick={() => setEditingTopics(true)}
                    >
                      Ubah
                    </button>
                  </p>
                )}
                {supportNeed !== "belum_jelas" && (
                  <SupportModeSwitch
                    value={supportNeed}
                    autoSwitchedFrom={needAutoSwitchedFrom}
                    disabled={isStreaming || isAnalyzing}
                    onChange={(next) => {
                      setSupportNeed(next);
                      setSolutionOfferOpen(false);
                    }}
                    onUndo={() => {
                      if (needAutoSwitchedFrom) setSupportNeed(needAutoSwitchedFrom);
                    }}
                  />
                )}
              </div>

              <button
                type="button"
                disabled={isStreaming || isAnalyzing}
                aria-disabled={userTurnCount === 0}
                aria-describedby={showEmptyStoryHint ? "belum-cerita-hint" : undefined}
                onClick={handleFinishSession}
                className="btn btn-secondary btn-sm min-h-[40px] shrink-0 rounded-full px-3.5 text-xs"
                style={{
                  backgroundColor: "var(--bg-light)",
                  ...(userTurnCount === 0 ? { opacity: 0.55 } : {}),
                }}
                title={userTurnCount === 0 ? "Ceritakan dulu sedikit, baru Lira bisa merangkum" : undefined}
              >
                {isAnalyzing && <LoadingSpinner size={14} />}
                <span>
                  {isAnalyzing ? "Merangkum..." : "Selesai & lihat ringkasan"}
                </span>
              </button>
            </div>

            {showEmptyStoryHint && (
              <div
                id="belum-cerita-hint"
                role="status"
                className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                style={{
                  backgroundColor: "var(--warning-bg)",
                  borderBottom: "1.5px solid var(--border-dark)",
                }}
              >
                <div className="min-w-0 text-sm">
                  <p className="font-bold">Kamu belum bercerita apa-apa.</p>
                  <p style={{ color: "var(--text-secondary)" }}>
                    {showTopicPicker
                      ? "Pilih topik dulu, lalu ceritakan apa yang kamu rasakan. Setelah itu Lira bisa membuatkan ringkasannya."
                      : "Tulis atau rekam sedikit ceritamu dulu. Setelah itu Lira bisa membuatkan ringkasannya."}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {!showTopicPicker && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm min-h-[40px] rounded-full px-3.5 text-xs"
                      onClick={() => {
                        setChatMode((m) => m ?? "text");
                        inputRef.current?.focus();
                      }}
                    >
                      Mulai bercerita
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm min-h-[40px] rounded-full px-3 text-xs"
                    onClick={() => setEmptyStoryHint(false)}
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}

            {/* Area Pesan Chat */}
            <div
              ref={logRef}
              role="log"
              aria-live="polite"
              aria-busy={isStreaming}
              className={`lira-chat-log ${chatMode !== "text" ? "max-md:hidden" : ""}`}
              style={{
                ...(viewportLogHeight
                  ? { maxHeight: `${viewportLogHeight}px` }
                  : {}),
                // Saat memilih topik, log dipadatkan agar pemilih topik tidak terpotong
                ...(showTopicPicker ? { flex: "0 1 auto", minBlockSize: 0 } : {}),
              }}
            >
              {messages.map((msg, idx) => {
                const isUser = msg.role === "user";
                const isLast = idx === messages.length - 1;
                const emptyStreaming =
                  !isUser && !msg.content && isStreaming && isLast;
                const msgId = msg.id ?? `msg-${idx}`;
                const isThisBubbleSpeaking =
                  !isUser &&
                  liraVoice.isSpeaking &&
                  liraVoice.speakingMessageId === msgId;
                const isThisBubblePreparing =
                  !isUser &&
                  liraVoice.isPreparingVoice &&
                  liraVoice.speakingMessageId === msgId;

                return (
                  <Fragment key={msgId}>
                  {choiceBubbles
                    .filter((c) => c.beforeIndex === idx)
                    .map((c) => (
                      <div
                        key={c.id}
                        className="flex items-end justify-end gap-2.5"
                      >
                        <div className="bubble bubble-user">{c.content}</div>
                      </div>
                    ))}
                  <div
                    className={`flex items-end gap-2.5 ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!isUser && (
                      <div
                        className="hidden shrink-0 items-center justify-center rounded-xl border border-[#2D2A26] bg-[#FFFFFF] p-1 min-[420px]:flex"
                        style={{ boxShadow: "2px 2px 0px #2D2A26" }}
                        aria-hidden="true"
                      >
                        <LiraMascot
                          state={emptyStreaming ? "thinking" : activeLiraState}
                          size={34}
                          decorative
                          isSpeaking={isThisBubbleSpeaking}
                          speakingLevel={liraVoice.speakingLevel}
                        />
                      </div>
                    )}
                    {emptyStreaming ? (
                      <div className="bubble bubble-ai flex items-center gap-2">
                        <LoadingSpinner size={16} />
                        <span className="typing" aria-hidden="true">
                          <span />
                          <span />
                          <span />
                        </span>
                        <span className="typing-text">
                          Lira sedang merangkai balasan
                        </span>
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
                          <div className="space-y-2">
                            <div>{msg.content}</div>
                            {!isUser && msg.content && (
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isThisBubbleSpeaking || isThisBubblePreparing) {
                                      liraVoice.stop();
                                    } else {
                                      liraVoice.speak(
                                        msg.content,
                                        activeLiraState,
                                        msgId,
                                      );
                                    }
                                  }}
                                  aria-label={
                                    isThisBubblePreparing
                                      ? "Suara Lira sedang disiapkan, klik untuk batal"
                                      : isThisBubbleSpeaking
                                        ? "Hentikan suara Lira"
                                        : "Dengarkan suara Lira"
                                  }
                                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-[#2D2A26]/30 bg-[#FFFFFF] px-2.5 py-0.5 text-[0.7rem] font-bold text-[#2D2A26] transition hover:bg-[#F9D05F]"
                                >
                                  <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={2.2}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                                  </svg>
                                  {isThisBubblePreparing && <LoadingSpinner size={12} />}
                                  <span>
                                    {isThisBubblePreparing
                                      ? "Menyiapkan suara..."
                                      : isThisBubbleSpeaking
                                        ? "Berhenti"
                                        : "Dengar Lira"}
                                  </span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  </Fragment>
                );
              })}
              {choiceBubbles
                .filter((c) => c.beforeIndex >= messages.length)
                .map((c) => (
                  <div key={c.id} className="flex items-end justify-end gap-2.5">
                    <div className="bubble bubble-user">{c.content}</div>
                  </div>
                ))}
            </div>

            {/* Area Notifikasi Galat / Loading & Composer Bawah */}
            <div
              className="space-y-3 p-4 sm:px-5"
              style={{
                backgroundColor: "var(--surface)",
                borderTop: "1.5px solid var(--border-dark)",
                ...(showTopicPicker
                  ? {
                      display: "flex",
                      flexDirection: "column",
                      flex: "1 1 auto",
                      minBlockSize: 0,
                    }
                  : {}),
              }}
            >
              {violenceInChat && <ViolenceSafetyCard />}

              {topicSuggestion && (
                <TopicShiftHint
                  suggestedTopic={topicSuggestion}
                  currentTopics={selectedTopics}
                  onSwitch={() => setSelectedTopics([topicSuggestion])}
                  onDismiss={() => setDismissedTopicSuggestion(topicSuggestion)}
                />
              )}

              {solutionOfferOpen && supportNeed === "didengar" && (
                <div
                  role="group"
                  aria-label="Tawaran bantuan mencari jalan keluar"
                  className="rounded-2xl p-3.5"
                  style={{
                    backgroundColor: "var(--bg-light)",
                    border: "1.5px solid var(--border-dark)",
                  }}
                >
                  <p className="text-sm font-semibold text-[#2D2A26]">
                    Mau Lira bantu pikirin langkahnya juga?
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSupportNeed("seimbang");
                        setSolutionOfferOpen(false);
                      }}
                      className="btn btn-secondary btn-sm rounded-full"
                    >
                      Iya, bantu
                    </button>
                    <button
                      type="button"
                      onClick={() => setSolutionOfferOpen(false)}
                      className="link-quiet text-sm"
                    >
                      Dengerin aja dulu
                    </button>
                  </div>
                </div>
              )}

              {followUpActive && userTurnCount === 0 && (
                <div
                  role="group"
                  aria-label="Pilih kabarmu hari ini"
                  className="rounded-2xl p-3.5"
                  style={{
                    backgroundColor: "var(--bg-light)",
                    border: "1.5px solid var(--border-dark)",
                  }}
                >
                  <p className="text-sm font-semibold text-[#2D2A26]">
                    Gimana kabarmu sekarang?
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {["Sudah lebih baik", "Masih bingung", "Masih sama saja"].map(
                      (label) => (
                        <button
                          key={label}
                          type="button"
                          disabled={isStreaming || isAnalyzing}
                          onClick={() => void sendMessage(label)}
                          className="btn btn-secondary btn-sm rounded-full"
                        >
                          {label}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              )}

              {userTurnCount >= 1 &&
                !showTopicPicker &&
                supportNeed === "belum_jelas" &&
                !needPickerDismissed && (
                <SupportNeedPicker
                  onSelect={(need) =>
                    announceAndSpeak(() => announceSupportNeed(need), "listening")
                  }
                  onDismiss={() => {
                    announceAndSpeak(() => announceSupportNeed("belum_jelas"), "listening");
                    setNeedPickerDismissed(true);
                  }}
                  disabled={isStreaming || isAnalyzing}
                />
              )}

              {errorMessage && (
                <div role="alert" className="status-note status-note--danger">
                  <p className="t-body font-medium">{errorMessage}</p>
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

              {isAnalyzing && (
                <LoadingStatusCard
                  compact
                  title="Merangkum ceritamu..."
                  description="Biasanya sekitar 10 detik."
                />
              )}

              {showTopicPicker ? (
                <TopicPicker
                  initialSelected={selectedTopics}
                  confirmLabel={selectedTopics.length === 0 ? "Mulai cerita" : "Simpan topik"}
                  onConfirm={(topics) => {
                    announceAndSpeak(() => setSelectedTopics(topics), "curious");
                    setEditingTopics(false);
                  }}
                  onCancel={selectedTopics.length > 0 ? () => setEditingTopics(false) : undefined}
                />
              ) : (
              <form
                ref={formRef}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (
                    voice.draft &&
                    !input.trim() &&
                    !voice.isRecording &&
                    !isStreaming &&
                    !isAnalyzing
                  ) {
                    setTranscriptRequiredError(true);
                    inputRef.current?.focus();
                    return;
                  }
                  if (!canSend) return;
                  void sendMessage(input);
                }}
                className="space-y-3"
              >
                <label htmlFor="chat-input" className="visually-hidden">
                  Ceritamu
                </label>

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
                  <div role="alert" className="status-note status-note--danger">
                    <p className="t-body font-medium">{voice.voiceError}</p>
                  </div>
                )}

                <p role="status" className="visually-hidden">
                  {voice.statusMessage ?? ""}
                </p>

                {transcriptRequiredError && (
                  <p
                    id="chat-transcript-error"
                    role="alert"
                    className="t-meta font-semibold"
                    style={{ color: "var(--danger-ink)" }}
                  >
                    Suaramu belum terbaca. Ketik singkat isinya di bawah.
                  </p>
                )}

                {chatMode === "vn" && !voice.isRecording && vnOnlyMobile && (
                  <p
                    className="t-meta text-center md:hidden"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Tekan mikrofon untuk mulai merekam. Tekan lagi untuk mengirim.
                  </p>
                )}

                <div
                  className={`flex items-end gap-2 sm:gap-2.5 ${
                    vnOnlyMobile ? "max-md:justify-center" : ""
                  }`}
                >
                  <textarea
                    ref={inputRef}
                    id="chat-input"
                    rows={2}
                    value={input}
                    readOnly={voice.isRecording}
                    disabled={isStreaming || isAnalyzing}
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
                            Math.abs(
                              e.timeStamp - lastCompositionEndRef.current,
                            ) < 50)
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
                      voice.isRecording
                        ? "Lira sedang mendengarkan suaramu..."
                        : "Tulis ceritamu di sini..."
                    }
                    className={`input-chat min-w-0 flex-1 ${
                      vnOnlyMobile ? "max-md:hidden" : ""
                    }`}
                  />
                  <VoiceRecordButton
                    isRecording={voice.isRecording}
                    isStarting={voice.isStarting}
                    disabled={
                      !voice.isRecording && (isStreaming || isAnalyzing)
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
                    aria-label={
                      isStreaming || isAnalyzing
                        ? "Sedang memproses pesan"
                        : "Kirim pesan"
                    }
                    title={
                      isStreaming || isAnalyzing
                        ? "Sedang memproses..."
                        : "Kirim pesan"
                    }
                    className={`btn btn-primary shrink-0 ${
                      vnOnlyMobile ? "max-md:hidden" : ""
                    }`}
                    style={{ width: 48, padding: 0 }}
                  >
                    {isStreaming || isAnalyzing ? (
                      <LoadingSpinner size={18} />
                    ) : (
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
                    )}
                  </button>
                </div>

                <p
                  id="chat-hint"
                  className={`t-meta ${vnOnlyMobile ? "max-md:hidden" : ""}`}
                >
                  Enter untuk kirim · Shift+Enter untuk baris baru
                </p>
              </form>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

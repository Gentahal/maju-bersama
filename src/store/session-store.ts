import { create } from "zustand";
import type { SessionChatMessage } from "@/lib/schemas/chat";
import type { ConversationPayload } from "@/lib/schemas/conversation";
import {
  TriageResultSchema,
  type SupportNeed,
  type TriageResult,
  type TriageResultInput,
} from "@/lib/schemas/triage";
import {
  DEFAULT_STORY_SELECTION,
  DEFAULT_STORY_SHEET,
  type StorySectionKey,
  type StorySectionSelection,
  type StorySheet,
} from "@/lib/schemas/story";
import type { CrisisSignalType } from "@/lib/safety/crisis-detector";
import { buildTopicOpening, getStoryTopic, OTHER_TOPIC_ID } from "@/lib/ai/story-topics";

export type SessionStage =
  | "chat"
  | "result_ringan"
  | "result_profesional"
  | "review_cerita"
  | "krisis";

export interface ClientConnectedUser {
  id: string;
  email: string;
  name: string;
  role: "STUDENT" | "COUNSELOR" | "ADMIN";
  faculty: string | null;
  /** false = email belum diverifikasi (tampilkan ajakan verifikasi). */
  emailVerified?: boolean;
}

/**
 * Pilihan pengguna lewat tombol (kategori / kebutuhan) yang ditampilkan sebagai bubble di chat.
 * Disimpan terpisah dari `messages` agar tidak ikut dihitung sebagai cerita pengguna
 * (kedalaman percakapan, deteksi topik, dan riwayat yang dikirim ke AI tidak terpengaruh).
 */
export interface ChoiceBubble {
  id: string;
  content: string;
  /** Muncul tepat sebelum pesan ke-`beforeIndex` pada `messages`. */
  beforeIndex: number;
}

interface SessionState {
  // Ephemeral Guest Mode state — never persisted to localStorage/sessionStorage (PRD F7)
  sessionToken: string;
  /** Id percakapan yang sedang dibuka; dibuat di klien agar simpan beruntun tidak menggandakan riwayat. */
  conversationId: string;
  /** Waktu sesi diakhiri; null bila masih berlangsung. */
  conversationEndedAt: string | null;
  /** Tiket psikolog bila ceritanya sudah diteruskan. */
  forwardedTicketId: string | null;
  connectedUser: ClientConnectedUser | null;
  hasConsented: boolean;
  ageStatus: "unset" | "adult_18_plus" | "under_18";
  stage: SessionStage;
  messages: SessionChatMessage[];
  choiceBubbles: ChoiceBubble[];
  /** Sesi lanjutan dari pengingat WhatsApp: tampilkan pilihan cepat sampai pengguna membalas. */
  followUpActive: boolean;
  /** Kebutuhan sebelum Lira beralih otomatis (mis. didengar → seimbang); dipakai untuk tombol "kembali". */
  needAutoSwitchedFrom: SupportNeed | null;
  depthStep: number; // 0 (surface) -> 5 (deepest), returns to 0 on surfacing
  crisisSignal: CrisisSignalType;
  emergencyDialogOpen: boolean;
  triageResult: TriageResult | null;
  storySheet: StorySheet;
  storySelection: StorySectionSelection;
  manualFallbackNotice: boolean;
  confidenceBefore: number | null;
  confidenceAfter: number | null;
  followUpIntent7Days: "ya" | "mungkin" | "belum" | null;

  acceptOnboarding: () => void;
  setConnectedUser: (user: ClientConnectedUser | null) => void;
  markUnder18: () => void;
  setStage: (stage: SessionStage) => void;
  addMessage: (message: SessionChatMessage) => void;
  updateLastAssistantMessage: (content: string) => void;
  setCrisisSignal: (signal: CrisisSignalType) => void;
  setEmergencyDialogOpen: (open: boolean) => void;
  setTriageResult: (result: TriageResultInput) => void;
  /** Kebutuhan yang dipilih pengguna: didengar saja / butuh saran. */
  supportNeed: SupportNeed;
  setSupportNeed: (need: SupportNeed) => void;
  /** Pilihan kebutuhan lewat tombol: tampil sebagai bubble pengguna + balasan singkat Lira. */
  announceSupportNeed: (need: SupportNeed) => void;
  /** Lira beralih otomatis karena permintaan pengguna di pesannya; `from` disimpan agar bisa dikembalikan. */
  autoSwitchSupportNeed: (next: SupportNeed, from: SupportNeed) => void;
  /** Memulai sesi lanjutan dari tautan pengingat WhatsApp dengan konteks cerita sebelumnya. */
  startFollowUpSession: (context: {
    topics: string[];
    supportNeed: SupportNeed;
    contextNote: string;
  }) => void;
  /** Topik cerita yang dipilih pengguna sebelum bercerita (maks. 2). */
  selectedTopics: string[];
  setSelectedTopics: (topics: string[]) => void;
  setStorySheet: (sheet: StorySheet) => void;
  setManualFallbackNotice: (notice: boolean) => void;
  updateStoryField: <K extends StorySectionKey>(
    key: K,
    value: StorySheet[K],
  ) => void;
  toggleStorySection: (key: StorySectionKey) => void;
  setConfidenceBefore: (score: number | null) => void;
  setConfidenceAfter: (score: number | null) => void;
  setFollowUpIntent7Days: (value: "ya" | "mungkin" | "belum" | null) => void;
  clearAllData: () => void;
  /** Mulai sesi cerita baru tanpa keluar dari akun. */
  resetSession: () => void;
  /** Membuka kembali percakapan dari riwayat; pengguna bisa melanjutkan ceritanya. */
  restoreConversation: (id: string, payload: ConversationPayload) => void;
  /** Menandai sesi sudah diakhiri (mis. melihat ringkasan). */
  markConversationEnded: () => void;
  /** Menandai ceritanya sudah dikirim ke psikolog/konselor. */
  markConversationForwarded: (ticketId: string) => void;
}

function createEphemeralToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function createConversationId(): string {
  return createEphemeralToken();
}

function revokeMessageVoiceNotes(messages: ReadonlyArray<SessionChatMessage>) {
  if (typeof URL === "undefined" || typeof URL.revokeObjectURL !== "function") {
    return;
  }
  for (const msg of messages) {
    if (msg.voiceNote?.objectUrl) {
      URL.revokeObjectURL(msg.voiceNote.objectUrl);
    }
  }
}

const SUPPORT_NEED_CHOICE_TEXT: Record<SupportNeed, string> = {
  didengar: "Aku mau didengar saja dulu",
  seimbang: "Aku mau didengar, tapi juga dibantu cari jalan keluar",
  solusi: "Aku butuh saran",
  belum_jelas: "Aku belum tahu",
};

const SUPPORT_NEED_ACK_TEXT: Record<SupportNeed, string> = {
  didengar:
    "Oke, aku dengerin dulu ya. Cerita aja sepuasnya, nggak perlu buru-buru cari jalan keluar. Kalau di tengah cerita kamu butuh saran, bilang aja, aku siap bantu.",
  seimbang:
    "Oke, aku dengerin sambil bantu pikirin jalan keluarnya. Cerita aja dulu, nanti aku kasih ide kecil yang bisa dicoba.",
  solusi:
    "Siap, kita pikirin langkahnya bareng-bareng. Ceritain dulu bagian yang paling bikin bingung, nanti kita cari jalan keluarnya pelan-pelan.",
  belum_jelas:
    "Nggak apa-apa kalau belum tahu. Cerita aja dulu. Nanti kalau kamu mau sekadar didengerin atau butuh saran, kita sesuaikan.",
};

function topicLabels(topicIds: ReadonlyArray<string>): string {
  return topicIds
    .map((id) => getStoryTopic(id)?.label ?? id)
    .join(" dan ");
}

const INITIAL_ASSISTANT_GREETING: SessionChatMessage = {
  id: "greeting-1",
  role: "assistant",
  content:
    "Hai, aku Lira, AI pendengarmu. Di sini kamu bebas cerita santai dan bisa berhenti kapan aja. Biar aku bisa nemenin dengan pas, kamu mau cerita soal apa hari ini?",
};

export const useSessionStore = create<SessionState>()((set) => ({
  sessionToken: createEphemeralToken(),
  conversationId: createConversationId(),
  conversationEndedAt: null,
  forwardedTicketId: null,
  connectedUser: null,
  hasConsented: false,
  ageStatus: "unset",
  stage: "chat",
  messages: [INITIAL_ASSISTANT_GREETING],
  choiceBubbles: [],
  followUpActive: false,
  needAutoSwitchedFrom: null,
  depthStep: 1,
  crisisSignal: "none",
  emergencyDialogOpen: false,
  triageResult: null,
  supportNeed: "belum_jelas",
  selectedTopics: [],
  storySheet: { ...DEFAULT_STORY_SHEET },
  storySelection: { ...DEFAULT_STORY_SELECTION },
  manualFallbackNotice: false,
  confidenceBefore: null,
  confidenceAfter: null,
  followUpIntent7Days: null,

  setSelectedTopics: (topics) =>
    set((state) => {
      const unchanged =
        topics.length === state.selectedTopics.length &&
        topics.every((t, i) => t === state.selectedTopics[i]);
      if (unchanged || topics.length === 0) {
        return { selectedTopics: topics };
      }

      const isFirstChoice = state.selectedTopics.length === 0;
      // Pembuka Lira hanya dikirim saat topik pertama kali dipilih dan belum ada cerita.
      const hasUserMessage = state.messages.some((m) => m.role === "user");
      const stamp = Date.now();
      const labels = topicLabels(topics).toLowerCase();
      const choice: ChoiceBubble = {
        id: `choice-topic-${stamp}`,
        content: `Aku mau cerita soal ${labels}`,
        beforeIndex: state.messages.length,
      };
      // Pembuka Lira hanya sekali; mengganti topik berikutnya cukup menampilkan pilihan pengguna.
      const opening: SessionChatMessage | null =
        isFirstChoice && !hasUserMessage
          ? {
              id: `topic-opening-${stamp}`,
              role: "assistant",
              content: buildTopicOpening(topics),
            }
          : null;
      return {
        selectedTopics: topics,
        choiceBubbles: [...state.choiceBubbles, choice],
        messages: opening ? [...state.messages, opening] : state.messages,
      };
    }),

  setSupportNeed: (supportNeed) => set({ supportNeed, needAutoSwitchedFrom: null }),

  autoSwitchSupportNeed: (next, from) =>
    set({ supportNeed: next, needAutoSwitchedFrom: from }),


  startFollowUpSession: ({ topics, supportNeed, contextNote }) =>
    set((state) => {
      revokeMessageVoiceNotes(state.messages);
      const note = contextNote.trim();
      return {
        sessionToken: createEphemeralToken(),
        conversationId: createConversationId(),
        conversationEndedAt: null,
        forwardedTicketId: null,
        stage: "chat",
        messages: [
          {
            id: `followup-${Date.now()}`,
            role: "assistant",
            content: note
              ? `Hai, senang kamu balik lagi. Kemarin kamu sempat cerita: "${note}". Gimana kabarmu hari ini?`
              : "Hai, senang kamu balik lagi. Kemarin kamu sempat cerita ke aku. Gimana kabarmu hari ini?",
          },
        ],
        choiceBubbles: [],
        followUpActive: true,
        depthStep: 1,
        crisisSignal: "none",
        emergencyDialogOpen: false,
        triageResult: null,
        supportNeed,
        selectedTopics: topics.length > 0 ? topics : [OTHER_TOPIC_ID],
        storySheet: { ...DEFAULT_STORY_SHEET },
        storySelection: { ...DEFAULT_STORY_SELECTION },
        manualFallbackNotice: false,
        confidenceBefore: null,
        confidenceAfter: null,
        followUpIntent7Days: null,
      };
    }),

  announceSupportNeed: (supportNeed) =>
    set((state) => {
      const stamp = Date.now();
      return {
        supportNeed,
        choiceBubbles: [
          ...state.choiceBubbles,
          {
            id: `choice-need-${stamp}`,
            content: SUPPORT_NEED_CHOICE_TEXT[supportNeed],
            beforeIndex: state.messages.length,
          },
        ],
        messages: [
          ...state.messages,
          {
            id: `need-ack-${stamp}`,
            role: "assistant",
            content: SUPPORT_NEED_ACK_TEXT[supportNeed],
          },
        ],
      };
    }),

  acceptOnboarding: () =>
    set({
      hasConsented: true,
      ageStatus: "adult_18_plus",
    }),

  setConnectedUser: (connectedUser) =>
    set((state) => ({
      connectedUser,
      hasConsented: connectedUser ? true : state.hasConsented,
      ageStatus: connectedUser ? "adult_18_plus" : state.ageStatus,
    })),

  markUnder18: () =>
    set({
      hasConsented: false,
      ageStatus: "under_18",
    }),

  setStage: (stage) =>
    set((state) => ({
      stage,
      // "Naik ke permukaan" metaphor when leaving chat into results or review (PRD 0.6 & F4)
      depthStep: stage === "chat" ? state.depthStep : 0,
    })),

  addMessage: (message) =>
    set((state) => {
      const nextMessages = [...state.messages, message];
      const userCount = nextMessages.filter((m) => m.role === "user").length;
      const nextDepth =
        state.stage === "chat" ? Math.min(5, Math.max(1, userCount)) : 0;
      return {
        messages: nextMessages,
        depthStep: nextDepth,
        // Pengguna melanjutkan ngobrol: sesi tidak lagi dianggap selesai.
        conversationEndedAt:
          message.role === "user" ? null : state.conversationEndedAt,
      };
    }),

  updateLastAssistantMessage: (content) =>
    set((state) => {
      const next = [...state.messages];
      const lastIndex = next.length - 1;
      if (lastIndex >= 0 && next[lastIndex].role === "assistant") {
        next[lastIndex] = { ...next[lastIndex], content };
      }
      return { messages: next };
    }),

  setCrisisSignal: (crisisSignal) =>
    set((state) => ({
      crisisSignal,
      emergencyDialogOpen:
        crisisSignal === "explicit" ? true : state.emergencyDialogOpen,
      stage: crisisSignal === "explicit" ? "krisis" : state.stage,
    })),

  setEmergencyDialogOpen: (emergencyDialogOpen) =>
    set({ emergencyDialogOpen }),

  setTriageResult: (input) => {
    const triageResult = TriageResultSchema.parse(input);
    set({
      triageResult,
      depthStep: 0,
      stage:
        triageResult.level === "krisis_akut"
          ? "krisis"
          : triageResult.level === "ringan"
            ? "result_ringan"
            : "result_profesional",
      emergencyDialogOpen: triageResult.level === "krisis_akut",
    });
  },

  setStorySheet: (storySheet) => set({ storySheet }),

  setManualFallbackNotice: (manualFallbackNotice) =>
    set({ manualFallbackNotice }),

  updateStoryField: (key, value) =>
    set((state) => ({
      storySheet: { ...state.storySheet, [key]: value },
    })),

  toggleStorySection: (key) =>
    set((state) => ({
      storySelection: {
        ...state.storySelection,
        [key]: !state.storySelection[key],
      },
    })),

  setConfidenceBefore: (confidenceBefore) => set({ confidenceBefore }),
  setConfidenceAfter: (confidenceAfter) => set({ confidenceAfter }),
  setFollowUpIntent7Days: (followUpIntent7Days) => set({ followUpIntent7Days }),

  resetSession: () =>
    set((state) => {
      revokeMessageVoiceNotes(state.messages);
      return {
        sessionToken: createEphemeralToken(),
        conversationId: createConversationId(),
        conversationEndedAt: null,
        forwardedTicketId: null,
        stage: "chat",
        messages: [INITIAL_ASSISTANT_GREETING],
        choiceBubbles: [],
        followUpActive: false,
        needAutoSwitchedFrom: null,
        depthStep: 1,
        crisisSignal: "none",
        emergencyDialogOpen: false,
        triageResult: null,
        supportNeed: "belum_jelas",
        selectedTopics: [],
        storySheet: { ...DEFAULT_STORY_SHEET },
        storySelection: { ...DEFAULT_STORY_SELECTION },
        manualFallbackNotice: false,
        confidenceBefore: null,
        confidenceAfter: null,
        followUpIntent7Days: null,
      };
    }),

  clearAllData: () =>
    set((state) => {
      revokeMessageVoiceNotes(state.messages);
      return {
        sessionToken: createEphemeralToken(),
        conversationId: createConversationId(),
        conversationEndedAt: null,
        forwardedTicketId: null,
        connectedUser: null,
        hasConsented: false,
        ageStatus: "unset",
        stage: "chat",
        messages: [INITIAL_ASSISTANT_GREETING],
        choiceBubbles: [],
        followUpActive: false,
        needAutoSwitchedFrom: null,
        depthStep: 1,
        crisisSignal: "none",
        emergencyDialogOpen: false,
        triageResult: null,
        supportNeed: "belum_jelas",
        selectedTopics: [],
        storySheet: { ...DEFAULT_STORY_SHEET },
        storySelection: { ...DEFAULT_STORY_SELECTION },
        manualFallbackNotice: false,
        confidenceBefore: null,
        confidenceAfter: null,
        followUpIntent7Days: null,
      };
    }),

  markConversationEnded: () =>
    set((state) =>
      state.conversationEndedAt
        ? {}
        : { conversationEndedAt: new Date().toISOString() },
    ),

  markConversationForwarded: (ticketId) =>
    set({ forwardedTicketId: ticketId, conversationEndedAt: new Date().toISOString() }),

  restoreConversation: (id, payload) =>
    set((state) => {
      revokeMessageVoiceNotes(state.messages);
      return {
        sessionToken: createEphemeralToken(),
        conversationId: id,
        conversationEndedAt: payload.endedAt,
        forwardedTicketId: payload.forwardedTicketId,
        stage: "chat",
        messages: payload.messages.map((m) => ({ id: m.id, role: m.role, content: m.content })),
        choiceBubbles: payload.choiceBubbles,
        followUpActive: false,
        needAutoSwitchedFrom: null,
        depthStep: 1,
        crisisSignal: "none",
        emergencyDialogOpen: false,
        triageResult: null,
        supportNeed: payload.supportNeed,
        selectedTopics: payload.selectedTopics,
        storySheet: { ...DEFAULT_STORY_SHEET },
        storySelection: { ...DEFAULT_STORY_SELECTION },
        manualFallbackNotice: false,
        confidenceBefore: null,
        confidenceAfter: null,
        followUpIntent7Days: null,
      };
    }),
}));

import { create } from "zustand";
import type { SessionChatMessage } from "@/lib/schemas/chat";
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
import { buildTopicOpening } from "@/lib/ai/story-topics";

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
}

interface SessionState {
  // Ephemeral Guest Mode state — never persisted to localStorage/sessionStorage (PRD F7)
  sessionToken: string;
  connectedUser: ClientConnectedUser | null;
  hasConsented: boolean;
  ageStatus: "unset" | "adult_18_plus" | "under_18";
  stage: SessionStage;
  messages: SessionChatMessage[];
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
}

function createEphemeralToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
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

const INITIAL_ASSISTANT_GREETING: SessionChatMessage = {
  id: "greeting-1",
  role: "assistant",
  content:
    "Hai, aku Lira, AI pendengarmu. Di sini kamu bebas cerita santai dan bisa berhenti kapan aja. Biar aku bisa nemenin dengan pas, kamu mau cerita soal apa hari ini?",
};

export const useSessionStore = create<SessionState>()((set) => ({
  sessionToken: createEphemeralToken(),
  connectedUser: null,
  hasConsented: false,
  ageStatus: "unset",
  stage: "chat",
  messages: [INITIAL_ASSISTANT_GREETING],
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
      const isFirstChoice = state.selectedTopics.length === 0;
      // Pembuka Lira hanya dikirim saat topik pertama kali dipilih dan belum ada cerita.
      const hasUserMessage = state.messages.some((m) => m.role === "user");
      const opening: SessionChatMessage | null =
        isFirstChoice && !hasUserMessage && topics.length > 0
          ? {
              id: `topic-opening-${Date.now()}`,
              role: "assistant",
              content: buildTopicOpening(topics),
            }
          : null;
      return {
        selectedTopics: topics,
        messages: opening ? [...state.messages, opening] : state.messages,
      };
    }),

  setSupportNeed: (supportNeed) => set({ supportNeed }),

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
        stage: "chat",
        messages: [INITIAL_ASSISTANT_GREETING],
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
        connectedUser: null,
        hasConsented: false,
        ageStatus: "unset",
        stage: "chat",
        messages: [INITIAL_ASSISTANT_GREETING],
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
}));

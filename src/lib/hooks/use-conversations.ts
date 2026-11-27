"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ConversationDetail,
  ConversationPayload,
  ConversationSummary,
} from "@/lib/schemas/conversation";

export type SaveState = "idle" | "saving" | "saved" | "error";
export type ListState = "idle" | "loading" | "ready" | "error";

function sortByRecent(items: ConversationSummary[]): ConversationSummary[] {
  return [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/**
 * Riwayat cerita akun: daftar, simpan otomatis, ganti judul, hapus.
 * Semua data berasal dari /api/student/conversations (terenkripsi di server).
 */
export function useConversations(enabled: boolean) {
  const [items, setItems] = useState<ConversationSummary[]>([]);
  const [listState, setListState] = useState<ListState>("idle");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  /** Waktu acuan pengelompokan (Hari ini/Kemarin), diisi saat data dimuat, bukan saat render. */
  const [asOf, setAsOf] = useState<Date | null>(null);
  const savingRef = useRef(Promise.resolve());

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/student/conversations", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { conversations: ConversationSummary[] };
      setItems(sortByRecent(data.conversations));
      setAsOf(new Date());
      setListState("ready");
    } catch {
      setListState("error");
    }
  }, []);

  // Muat pertama kali: state hanya diisi setelah respons (di callback), bukan sinkron di efek.
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetch("/api/student/conversations", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<{ conversations: ConversationSummary[] }>;
      })
      .then((data) => {
        if (cancelled) return;
        setItems(sortByRecent(data.conversations));
        setAsOf(new Date());
        setListState("ready");
      })
      .catch(() => {
        if (!cancelled) setListState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  /** Muat ulang dari tombol "Coba lagi": tampilkan status memuat dulu. */
  const retry = useCallback(() => {
    setListState("loading");
    void refresh();
  }, [refresh]);

  /** Penyimpanan diurutkan satu per satu agar versi lama tidak menimpa yang baru. */
  const save = useCallback((id: string, payload: ConversationPayload) => {
    const job = savingRef.current.then(async () => {
      setSaveState("saving");
      try {
        const res = await fetch("/api/student/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, ...payload }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { conversation: ConversationSummary };
        setItems((prev) =>
          sortByRecent([data.conversation, ...prev.filter((c) => c.id !== id)]),
        );
        setAsOf(new Date());
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    });
    savingRef.current = job;
    return job;
  }, []);

  const open = useCallback(
    async (id: string): Promise<ConversationDetail | null> => {
      try {
        const res = await fetch(`/api/student/conversations/${encodeURIComponent(id)}`, {
          cache: "no-store",
        });
        if (!res.ok) return null;
        const data = (await res.json()) as { conversation: ConversationDetail };
        return data.conversation;
      } catch {
        return null;
      }
    },
    [],
  );

  const rename = useCallback(async (id: string, title: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/student/conversations/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { conversation: ConversationSummary };
      setItems((prev) => prev.map((c) => (c.id === id ? { ...c, title: data.conversation.title } : c)));
      return true;
    } catch {
      return false;
    }
  }, []);

  const remove = useCallback(async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/student/conversations/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 404) return false;
      setItems((prev) => prev.filter((c) => c.id !== id));
      return true;
    } catch {
      return false;
    }
  }, []);

  const removeAll = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch("/api/student/conversations", { method: "DELETE" });
      if (!res.ok) return false;
      setItems([]);
      return true;
    } catch {
      return false;
    }
  }, []);

  return { items, asOf, listState, saveState, refresh, retry, save, open, rename, remove, removeAll };
}

export type ConversationsApi = ReturnType<typeof useConversations>;

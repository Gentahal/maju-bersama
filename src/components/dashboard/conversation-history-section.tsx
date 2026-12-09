"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { groupConversations } from "@/lib/conversations/group";
import { fetchConversation, useConversations } from "@/lib/hooks/use-conversations";
import {
  MAX_TITLE_LENGTH,
  type ConversationDetail,
  type ConversationStatus,
  type ConversationSummary,
} from "@/lib/schemas/conversation";
import type { CaseTicketRecord } from "@/lib/db/connected-store";
import { useSessionStore } from "@/store/session-store";

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const STATUS_BADGE: Record<ConversationStatus, { label: string; bg: string }> = {
  active: { label: "Berlangsung", bg: "var(--mustard)" },
  ended: { label: "Selesai · bisa dilanjutkan", bg: "var(--mint)" },
  forwarded: { label: "Diteruskan ke psikolog", bg: "var(--soft-blue)" },
};

/** Isi chat tersimpan, hanya dibaca (untuk percakapan yang sudah diteruskan ke psikolog). */
function TranscriptView({ id }: { id: string }) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [detail, setDetail] = useState<ConversationDetail | null>(null);

  // Dimuat saat dibuka pengguna; state hanya diisi setelah respons (di callback).
  useEffect(() => {
    let active = true;
    void fetchConversation(id).then((d) => {
      if (!active) return;
      setDetail(d);
      setState(d ? "ready" : "error");
    });
    return () => {
      active = false;
    };
  }, [id]);

  if (state === "loading") {
    return <p className="t-meta">Memuat chat…</p>;
  }
  if (state === "error" || !detail) {
    return <p className="t-meta">Chat belum bisa dibuka. Coba lagi nanti.</p>;
  }
  return (
    <ol
      aria-label="Isi chat dengan Lira (hanya dibaca)"
      className="max-h-72 space-y-2 overflow-y-auto rounded-xl p-3"
      style={{
        listStyle: "none",
        margin: 0,
        backgroundColor: "var(--bg-light)",
        border: "1px solid var(--line-soft)",
      }}
    >
      {detail.payload.messages.map((m) => (
        <li key={m.id} className="text-[0.8125rem] leading-relaxed">
          <span className="font-bold">{m.role === "user" ? "Kamu" : "Lira"}: </span>
          <span style={{ color: "var(--text-secondary)" }}>{m.content}</span>
        </li>
      ))}
    </ol>
  );
}

function HistoryItem({
  item,
  ticket,
  compact,
  onRename,
  onDelete,
}: {
  item: ConversationSummary;
  ticket: CaseTicketRecord | null;
  compact: boolean;
  onRename: (id: string, title: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}) {
  const [mode, setMode] = useState<"view" | "rename" | "confirm">("view");
  const [draft, setDraft] = useState(item.title);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [showChat, setShowChat] = useState(false);

  const forwarded = item.status === "forwarded";
  const badge = STATUS_BADGE[item.status];

  const submitRename = async () => {
    const next = draft.trim();
    if (!next || next === item.title) {
      setMode("view");
      return;
    }
    setPending(true);
    const ok = await onRename(item.id, next);
    setPending(false);
    setFailed(!ok);
    if (ok) setMode("view");
  };

  return (
    <li
      className={compact ? "rounded-2xl p-3.5" : "card"}
      style={
        compact
          ? { backgroundColor: "#FFFFFF", border: "1.5px solid var(--border-dark)" }
          : { backgroundColor: "#FFFFFF" }
      }
    >
      {mode === "rename" ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submitRename();
          }}
        >
          <label className="sr-only" htmlFor={`judul-${item.id}`}>
            Judul percakapan
          </label>
          <input
            id={`judul-${item.id}`}
            autoFocus
            value={draft}
            maxLength={MAX_TITLE_LENGTH}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setMode("view");
            }}
            disabled={pending}
            className="min-h-[40px] min-w-0 flex-1 rounded-xl border-[1.5px] border-[#2D2A26] bg-white px-3 text-sm"
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
            Simpan
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setMode("view")}
            disabled={pending}
          >
            Batal
          </button>
          {failed && (
            <p className="t-meta w-full" role="alert">
              Judul belum bisa disimpan. Coba lagi.
            </p>
          )}
        </form>
      ) : (
        <div className="space-y-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="chip px-2.5 py-0.5 text-[0.6875rem] font-bold"
                style={{ backgroundColor: badge.bg }}
              >
                {badge.label}
              </span>
              <span className="t-meta">
                {item.messageCount} pesan kamu · {formatWhen(item.updatedAt)}
              </span>
            </div>
            <p
              className="mt-1.5 truncate text-[0.9375rem] font-semibold text-[#2D2A26]"
              title={item.title}
            >
              {item.title}
            </p>
            {forwarded && (
              <p className="t-meta mt-0.5">
                {ticket?.storySheetJson.perasaan
                  ? `Cerita terkirim: “${ticket.storySheetJson.perasaan}”`
                  : "Ceritanya sudah dikirim ke psikolog."}{" "}
                Percakapan ini tidak dilanjutkan; mau cerita lagi, mulai Cerita baru.
              </p>
            )}
            {item.status === "ended" && (
              <p className="t-meta mt-0.5">
                Belum diteruskan ke psikolog. Kamu bisa lanjut ngobrol dengan Lira dan Lira
                masih ingat ceritanya.
              </p>
            )}
          </div>

          {mode === "confirm" ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold">Hapus percakapan ini?</span>
              <button
                type="button"
                autoFocus
                className="btn btn-secondary btn-sm"
                onClick={() => setMode("view")}
                disabled={pending}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={pending}
                onClick={async () => {
                  setPending(true);
                  const ok = await onDelete(item.id);
                  setPending(false);
                  if (!ok) setMode("view");
                }}
              >
                Hapus
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {forwarded ? (
                <>
                  {item.ticketId && (
                    <a href={`#tiket-${item.ticketId}`} className="btn btn-primary btn-sm">
                      Lihat cerita terkirim
                    </a>
                  )}
                  <button
                    type="button"
                    aria-expanded={showChat}
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShowChat((v) => !v)}
                  >
                    {showChat ? "Tutup chat" : "Lihat chat"}
                  </button>
                </>
              ) : (
                <Link
                  href={`/cerita?riwayat=${encodeURIComponent(item.id)}`}
                  className="btn btn-primary btn-sm"
                >
                  Lanjutkan
                </Link>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setDraft(item.title);
                  setFailed(false);
                  setMode("rename");
                }}
              >
                Ubah judul
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label={`Hapus percakapan: ${item.title}`}
                onClick={() => setMode("confirm")}
              >
                Hapus
              </button>
            </div>
          )}

          {forwarded && showChat && <TranscriptView id={item.id} />}
        </div>
      )}
    </li>
  );
}

/**
 * Riwayat chat dengan Lira.
 * - variant "panel": kartu di kolom dasbor; tingginya mengikuti kolom di sebelahnya dan isinya bisa di-scroll.
 * - variant "section": bagian selebar halaman (dipakai saat check-in hari ini belum diisi).
 */
export function ConversationHistorySection({
  variant = "section",
  tickets = [],
  className = "",
}: {
  variant?: "panel" | "section";
  tickets?: ReadonlyArray<CaseTicketRecord>;
  className?: string;
}) {
  const { items, asOf, listState, retry, rename, remove } = useConversations(true);
  const resetSession = useSessionStore((s) => s.resetSession);
  const groups = useMemo(() => (asOf ? groupConversations(items, asOf) : []), [items, asOf]);
  const loading = (listState === "idle" || listState === "loading") && items.length === 0;
  const ticketById = useMemo(() => new Map(tickets.map((t) => [t.id, t])), [tickets]);
  const isPanel = variant === "panel";

  const body = (
    <>
      {loading && (
        <p className="t-body" style={{ color: "var(--text-secondary)" }}>
          Memuat riwayat…
        </p>
      )}

      {listState === "error" && items.length === 0 && (
        <div>
          <p className="t-body" style={{ color: "var(--text-secondary)" }}>
            Riwayat belum bisa dimuat.
          </p>
          <button type="button" className="link-quiet mt-1 text-sm" onClick={retry}>
            Coba lagi
          </button>
        </div>
      )}

      {listState === "ready" && items.length === 0 && (
        <p className="t-body" style={{ color: "var(--text-secondary)" }}>
          Belum ada riwayat. Percakapanmu akan muncul di sini setelah kamu bercerita ke Lira.
        </p>
      )}

      {groups.map((group) => (
        <div key={group.label} className="space-y-2">
          <h3 className="t-meta font-bold uppercase tracking-wide">{group.label}</h3>
          <ul className="space-y-2" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {group.items.map((item) => (
              <HistoryItem
                key={item.id}
                item={item}
                ticket={item.ticketId ? (ticketById.get(item.ticketId) ?? null) : null}
                compact={isPanel}
                onRename={rename}
                onDelete={remove}
              />
            ))}
          </ul>
        </div>
      ))}
    </>
  );

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0">
        <h2 id="riwayat-chat-heading" className="t-h2 font-bold">
          Riwayat chat dengan Lira
        </h2>
        <p className="t-meta">
          Tersimpan otomatis di akunmu (terenkripsi). Lanjutkan kapan saja atau hapus yang tidak
          perlu.
        </p>
      </div>
      {/* Mulai sesi kosong: state sesi lama dibersihkan dulu agar tidak terbawa ke cerita baru. */}
      <Link
        href="/cerita?baru=1"
        onClick={() => resetSession()}
        className="btn btn-secondary btn-sm"
      >
        Cerita baru
      </Link>
    </div>
  );

  if (isPanel) {
    return (
      <section
        aria-labelledby="riwayat-chat-heading"
        className={`card-elevated flex min-h-[320px] flex-col gap-4 ${className}`}
      >
        {header}
        {/* Di layar lebar isi diposisikan absolut agar tinggi kartu mengikuti kolom sebelahnya, lalu di-scroll. */}
        <div className="relative min-h-0 flex-1">
          <div
            tabIndex={0}
            aria-label="Daftar riwayat chat (bisa di-scroll)"
            className="max-h-[440px] space-y-4 overflow-y-auto pr-1 lg:absolute lg:inset-0 lg:max-h-none"
          >
            {body}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="riwayat-chat-heading" className={`space-y-4 ${className}`}>
      {header}
      <div className="space-y-4">{body}</div>
    </section>
  );
}

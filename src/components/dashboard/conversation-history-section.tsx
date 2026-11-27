"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { groupConversations } from "@/lib/conversations/group";
import { useConversations } from "@/lib/hooks/use-conversations";
import { MAX_TITLE_LENGTH, type ConversationSummary } from "@/lib/schemas/conversation";

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function HistoryItem({
  item,
  onRename,
  onDelete,
}: {
  item: ConversationSummary;
  onRename: (id: string, title: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}) {
  const [mode, setMode] = useState<"view" | "rename" | "confirm">("view");
  const [draft, setDraft] = useState(item.title);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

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
    <li className="card bg-[#FFFFFF]">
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <Link
              href={`/cerita?riwayat=${encodeURIComponent(item.id)}`}
              className="block truncate text-[0.9375rem] font-semibold text-[#2D2A26] underline-offset-2 hover:underline"
              title={item.title}
            >
              {item.title}
            </Link>
            <p className="t-meta">
              {item.messageCount} pesan kamu · {formatWhen(item.updatedAt)}
            </p>
          </div>

          {mode === "confirm" ? (
            <div className="flex items-center gap-2">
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
            <div className="flex items-center gap-2">
              <Link
                href={`/cerita?riwayat=${encodeURIComponent(item.id)}`}
                className="btn btn-primary btn-sm"
              >
                Lanjutkan
              </Link>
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
        </div>
      )}
    </li>
  );
}

/** Riwayat chat dengan Lira, ditampilkan di dasbor di bawah "Cerita yang kamu kirim". */
export function ConversationHistorySection() {
  const { items, asOf, listState, retry, rename, remove } = useConversations(true);
  const groups = useMemo(() => (asOf ? groupConversations(items, asOf) : []), [items, asOf]);
  const loading = (listState === "idle" || listState === "loading") && items.length === 0;

  return (
    <section aria-labelledby="riwayat-chat-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="riwayat-chat-heading" className="t-h2 font-bold">
            Riwayat chat dengan Lira
          </h2>
          <p className="t-meta">
            Percakapanmu tersimpan otomatis di akun (terenkripsi). Lanjutkan kapan saja atau hapus
            yang tidak perlu.
          </p>
        </div>
        <Link href="/cerita?baru=1" className="btn btn-secondary btn-sm">
          Cerita baru
        </Link>
      </div>

      {loading && (
        <div className="card">
          <p className="t-body" style={{ color: "var(--text-secondary)" }}>
            Memuat riwayat…
          </p>
        </div>
      )}

      {listState === "error" && items.length === 0 && (
        <div className="card">
          <p className="t-body" style={{ color: "var(--text-secondary)" }}>
            Riwayat belum bisa dimuat.
          </p>
          <button type="button" className="btn-text mt-1 text-sm" onClick={retry}>
            Coba lagi
          </button>
        </div>
      )}

      {listState === "ready" && items.length === 0 && (
        <div className="card">
          <p className="t-body" style={{ color: "var(--text-secondary)" }}>
            Belum ada riwayat. Percakapanmu akan muncul di sini setelah kamu bercerita ke Lira.
          </p>
        </div>
      )}

      {groups.map((group) => (
        <div key={group.label} className="space-y-2">
          <h3 className="t-meta font-bold uppercase tracking-wide">{group.label}</h3>
          <ul className="space-y-2" style={{ listStyle: "none", padding: 0 }}>
            {group.items.map((item) => (
              <HistoryItem key={item.id} item={item} onRename={rename} onDelete={remove} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

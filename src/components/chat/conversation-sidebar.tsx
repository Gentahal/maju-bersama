"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { groupConversations } from "@/lib/conversations/group";
import type { ListState, SaveState } from "@/lib/hooks/use-conversations";
import type { ConversationSummary } from "@/lib/schemas/conversation";
import { MAX_TITLE_LENGTH } from "@/lib/schemas/conversation";

interface PanelProps {
  items: ConversationSummary[];
  asOf: Date | null;
  listState: ListState;
  saveState: SaveState;
  activeId: string;
  /** Mengunci aksi saat Lira sedang membalas atau merangkum. */
  busy: boolean;
  onNew: () => void;
  onOpen: (id: string) => void;
  onRename: (id: string, title: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onRetry: () => void;
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
    </svg>
  );
}

function ConversationRow({
  item,
  active,
  busy,
  onOpen,
  onRename,
  onDelete,
}: {
  item: ConversationSummary;
  active: boolean;
  busy: boolean;
  onOpen: (id: string) => void;
  onRename: (id: string, title: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}) {
  const [mode, setMode] = useState<"view" | "rename" | "confirm">("view");
  const [draft, setDraft] = useState(item.title);
  const [pending, setPending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mode === "rename") inputRef.current?.select();
  }, [mode]);

  const submitRename = async () => {
    const next = draft.trim();
    if (!next || next === item.title) {
      setMode("view");
      return;
    }
    setPending(true);
    await onRename(item.id, next);
    setPending(false);
    setMode("view");
  };

  if (mode === "rename") {
    return (
      <li className="lira-history-row lira-history-row--editing">
        <form
          className="flex w-full items-center gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            void submitRename();
          }}
        >
          <label className="sr-only" htmlFor={`rename-${item.id}`}>
            Judul percakapan
          </label>
          <input
            id={`rename-${item.id}`}
            ref={inputRef}
            value={draft}
            maxLength={MAX_TITLE_LENGTH}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setMode("view");
            }}
            className="lira-history-input"
            disabled={pending}
          />
          <button type="submit" className="btn btn-primary btn-sm min-h-[34px] px-2.5 text-xs" disabled={pending}>
            Simpan
          </button>
        </form>
      </li>
    );
  }

  if (mode === "confirm") {
    return (
      <li className="lira-history-row lira-history-row--confirm">
        <p className="w-full text-xs font-semibold">Hapus percakapan ini?</p>
        <div className="flex w-full gap-1.5">
          <button
            type="button"
            autoFocus
            className="btn btn-secondary btn-sm min-h-[34px] flex-1 px-2 text-xs"
            onClick={() => setMode("view")}
            disabled={pending}
          >
            Batal
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm min-h-[34px] flex-1 px-2 text-xs"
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
      </li>
    );
  }

  return (
    <li className={`lira-history-row ${active ? "lira-history-row--active" : ""}`}>
      <button
        type="button"
        className="lira-history-open"
        aria-current={active ? "true" : undefined}
        disabled={busy}
        onClick={() => onOpen(item.id)}
        title={item.title}
      >
        <span className="lira-history-title">{item.title}</span>
      </button>
      <span className="lira-history-actions">
        <button
          type="button"
          className="lira-history-icon"
          aria-label={`Ubah judul: ${item.title}`}
          onClick={() => {
            setDraft(item.title);
            setMode("rename");
          }}
        >
          <PencilIcon />
        </button>
        <button
          type="button"
          className="lira-history-icon"
          aria-label={`Hapus: ${item.title}`}
          disabled={busy && active}
          onClick={() => setMode("confirm")}
        >
          <TrashIcon />
        </button>
      </span>
    </li>
  );
}

/** Isi panel riwayat: tombol "Cerita baru" + daftar percakapan per kelompok waktu. */
export function ConversationPanel(props: PanelProps) {
  const { items, asOf, listState, saveState, activeId, busy, onNew, onOpen, onRename, onDelete, onRetry } = props;
  const groups = useMemo(() => (asOf ? groupConversations(items, asOf) : []), [items, asOf]);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <button
        type="button"
        className="btn btn-primary w-full justify-center gap-2"
        onClick={onNew}
        disabled={busy}
      >
        <PlusIcon />
        <span>Cerita baru</span>
      </button>

      <nav aria-label="Riwayat cerita" className="lira-history-scroll">
        {(listState === "loading" || listState === "idle") && items.length === 0 && (
          <p className="t-meta px-1">Memuat riwayat…</p>
        )}

        {listState === "error" && items.length === 0 && (
          <div className="px-1">
            <p className="t-meta">Riwayat belum bisa dimuat.</p>
            <button type="button" className="btn-text mt-1 text-xs" onClick={onRetry}>
              Coba lagi
            </button>
          </div>
        )}

        {listState === "ready" && items.length === 0 && (
          <p className="t-meta px-1">
            Belum ada riwayat. Ceritamu akan tersimpan di sini setelah kamu mulai bercerita.
          </p>
        )}

        {groups.map((group) => (
          <section key={group.label} className="mb-3">
            <h3 className="lira-history-group">{group.label}</h3>
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => (
                <ConversationRow
                  key={item.id}
                  item={item}
                  active={item.id === activeId}
                  busy={busy}
                  onOpen={onOpen}
                  onRename={onRename}
                  onDelete={onDelete}
                />
              ))}
            </ul>
          </section>
        ))}
      </nav>

      <p className="t-meta px-1 text-[0.7rem]" role="status" aria-live="polite">
        {saveState === "saving" && "Menyimpan…"}
        {saveState === "saved" && "Tersimpan di akunmu (dienkripsi)."}
        {saveState === "error" && "Belum bisa menyimpan. Ceritamu tetap ada di layar."}
        {saveState === "idle" && "Cerita disimpan otomatis di akunmu."}
      </p>
    </div>
  );
}

/** Sidebar tetap untuk layar lebar (xl ke atas). */
export function ConversationSidebar(props: PanelProps) {
  return (
    <aside className="lira-history-sidebar" aria-label="Riwayat cerita">
      <h2 className="lira-history-heading">Riwayat</h2>
      <ConversationPanel {...props} />
    </aside>
  );
}

/** Laci untuk layar sempit, memakai <dialog> agar fokus dan tombol Esc benar. */
export function ConversationDrawer({
  open,
  onClose,
  ...panel
}: PanelProps & { open: boolean; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="riwayat-drawer-title"
      className="lira-history-drawer"
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="flex h-full min-h-0 flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <h2 id="riwayat-drawer-title" className="lira-history-heading">
            Riwayat
          </h2>
          <button type="button" className="btn btn-secondary btn-sm min-h-[36px] px-3 text-xs" onClick={onClose}>
            Tutup
          </button>
        </div>
        <div className="min-h-0 flex-1">
          <ConversationPanel {...panel} />
        </div>
      </div>
    </dialog>
  );
}

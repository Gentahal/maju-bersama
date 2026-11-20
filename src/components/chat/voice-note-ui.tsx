"use client";

import { useId } from "react";
import type { VoiceNoteAttachment } from "@/lib/schemas/chat";
import { formatDuration, MAX_VOICE_NOTE_SECONDS } from "@/lib/audio/voice-note";
import { LoadingSpinner } from "@/components/ui/loading-indicator";

export function VoiceRecordButton({
  isRecording,
  isStarting = false,
  disabled,
  onToggle,
}: {
  isRecording: boolean;
  isStarting?: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={isRecording}
      aria-disabled={disabled || isStarting}
      aria-label={
        isStarting
          ? "Menyiapkan mikrofon"
          : isRecording
            ? "Selesai dan kirim pesan suara"
            : "Rekam pesan suara"
      }
      title={
        isStarting
          ? "Menyiapkan mikrofon..."
          : isRecording
            ? "Selesai & kirim pesan suara"
            : "Rekam pesan suara"
      }
      onClick={() => {
        if (disabled || isStarting) return;
        onToggle();
      }}
      className={`btn btn-secondary shrink-0 voice-mic-btn ${
        isRecording ? "voice-mic-btn--active" : ""
      }`}
    >
      {isStarting ? (
        <LoadingSpinner size={18} />
      ) : isRecording ? (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <rect x="6" y="6" width="12" height="12" rx="3" />
        </svg>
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
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0" />
          <path d="M12 18v3" />
          <path d="M8.5 21h7" />
        </svg>
      )}
    </button>
  );
}

export function VoiceRecordingBanner({
  elapsedSec,
  levels,
  onStop,
  onCancel,
}: {
  elapsedSec: number;
  levels: ReadonlyArray<number>;
  onStop: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="voice-bar" role="group" aria-label="Kontrol rekaman suara">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
        <span className="voice-dot" aria-hidden="true" />
        <div className="min-w-0">
          <p className="t-body font-semibold" style={{ color: "var(--text-primary)" }}>
            Merekam pesan suara
          </p>
          <p
            className="t-meta tnum"
            aria-live="off"
            style={{ color: "var(--text-secondary)" }}
          >
            {formatDuration(elapsedSec)} / {formatDuration(MAX_VOICE_NOTE_SECONDS)}
          </p>
        </div>

        <div className="voice-level" aria-hidden="true">
          {levels.map((level, index) => (
            <span
              key={index}
              className="voice-level-bar"
              style={{ transform: `scaleY(${level.toFixed(2)})` }}
            />
          ))}
        </div>
      </div>

      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <button
          type="button"
          onClick={onCancel}
          className="btn btn-secondary btn-sm flex-1 sm:flex-initial"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onStop}
          className="btn btn-primary btn-sm flex-1 sm:flex-initial"
        >
          <span>Kirim suara</span>
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 12h14" />
            <path d="M12 5.5 18.5 12 12 18.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export function VoiceDraftPreview({
  draft,
  hasTranscript,
  speechSupported,
  onRemove,
}: {
  draft: VoiceNoteAttachment;
  hasTranscript: boolean;
  speechSupported: boolean;
  onRemove: () => void;
}) {
  const titleId = useId();
  const hintId = useId();

  return (
    <figure className="voice-draft" aria-labelledby={titleId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption id={titleId} className="t-label" style={{ color: "var(--text-primary)" }}>
          Pesan suara siap dikirim{" "}
          <span className="tnum" style={{ color: "var(--text-secondary)" }}>
            ({formatDuration(draft.durationSec)})
          </span>
        </figcaption>
        <button
          type="button"
          onClick={onRemove}
          className="btn btn-secondary btn-sm"
        >
          Hapus rekaman
        </button>
      </div>

      <audio
        controls
        preload="metadata"
        src={draft.objectUrl}
        aria-labelledby={titleId}
        aria-describedby={hintId}
        className="voice-audio"
      />

      <p
        id={hintId}
        className="t-meta"
        style={{ color: "var(--text-secondary)" }}
      >
        {hasTranscript
          ? "Periksa atau ubah transkrip di bawah sebelum menekan Kirim."
          : speechSupported
            ? "Suara belum terbaca jadi teks. Ketik ringkas apa yang kamu ceritakan di bawah agar bisa dibaca AI."
            : "Transkrip suara otomatis tidak tersedia di browser ini. Ketik ringkas ceritamu di bawah supaya bisa diproses AI."}
      </p>
    </figure>
  );
}

export function VoiceBubbleContent({
  voiceNote,
  content,
}: {
  voiceNote: VoiceNoteAttachment;
  content: string;
}) {
  const captionId = useId();
  const transcriptId = useId();

  return (
    <figure className="voice-bubble-figure">
      <figcaption
        id={captionId}
        className="voice-bubble-meta"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0" />
          <path d="M12 18v3" />
        </svg>
        <span>Pesan suara</span>
        <span className="tnum">· {formatDuration(voiceNote.durationSec)}</span>
      </figcaption>

      <audio
        controls
        preload="metadata"
        src={voiceNote.objectUrl}
        aria-labelledby={captionId}
        aria-describedby={transcriptId}
        className="voice-audio"
      />

      <p id={transcriptId} className="voice-bubble-transcript">
        {content}
      </p>
    </figure>
  );
}


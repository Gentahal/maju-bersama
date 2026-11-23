import type { jsPDF as JsPdfType } from "jspdf";
import type {
  StorySectionSelection,
  StorySheet,
} from "@/lib/schemas/story";

/**
 * Lembar Cerita memakai tema Warm Editorial (#FAF8F3 / #2D2A26 / #6E675D),
 * karena ini satu-satunya keluaran yang dibawa pengguna keluar aplikasi.
 * Suara orang pertama, karena dibaca konselor.
 */

const PAPER = {
  text: [45, 42, 38] as const,
  muted: [110, 103, 93] as const,
  accent: [45, 42, 38] as const,
  rule: [224, 215, 199] as const,
};

export interface SheetSection {
  key: keyof StorySheet;
  label: string;
  value: string;
  quote?: boolean;
  boxed?: boolean;
  ratingScore?: number;
}

interface EmbeddedFontBundle {
  regular: string;
  semibold: string;
  bold: string;
}

let cachedFonts: EmbeddedFontBundle | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function fetchFontBase64(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch font ${url}`);
  }
  const buffer = await res.arrayBuffer();
  return arrayBufferToBase64(buffer);
}

async function loadPlusJakartaSansBundle(): Promise<EmbeddedFontBundle | null> {
  if (cachedFonts) return cachedFonts;
  if (typeof window === "undefined" || typeof fetch !== "function") {
    return null;
  }

  try {
    const [regular, semibold, bold] = await Promise.all([
      fetchFontBase64("/fonts/PlusJakartaSans-Regular.ttf"),
      fetchFontBase64("/fonts/PlusJakartaSans-SemiBold.ttf"),
      fetchFontBase64("/fonts/PlusJakartaSans-Bold.ttf"),
    ]);
    cachedFonts = { regular, semibold, bold };
    return cachedFonts;
  } catch {
    return null;
  }
}

function registerDocumentFonts(
  doc: JsPdfType,
  fonts: EmbeddedFontBundle | null,
): { regular: string; semibold: string; bold: string } {
  if (!fonts) {
    return {
      regular: "helvetica",
      semibold: "helvetica",
      bold: "helvetica",
    };
  }

  doc.addFileToVFS("PlusJakartaSans-Regular.ttf", fonts.regular);
  doc.addFileToVFS("PlusJakartaSans-SemiBold.ttf", fonts.semibold);
  doc.addFileToVFS("PlusJakartaSans-Bold.ttf", fonts.bold);

  doc.addFont("PlusJakartaSans-Regular.ttf", "PlusJakartaSans", "normal");
  doc.addFont(
    "PlusJakartaSans-SemiBold.ttf",
    "PlusJakartaSansSemiBold",
    "normal",
  );
  doc.addFont("PlusJakartaSans-Bold.ttf", "PlusJakartaSans", "bold");

  return {
    regular: "PlusJakartaSans",
    semibold: "PlusJakartaSansSemiBold",
    bold: "PlusJakartaSans",
  };
}

export function buildPrintableSections(
  story: StorySheet,
  selection: StorySectionSelection,
): SheetSection[] {
  const raw: SheetSection[] = [
    {
      key: "perasaan",
      label: "Yang saya rasakan",
      value: story.perasaan.trim(),
      quote: true,
    },
    {
      key: "durasi",
      label: "Sejak kapan",
      value: story.durasi.trim(),
    },
    {
      key: "pemicu",
      label: "Pemicu yang saya sadari",
      value: story.pemicu.trim(),
    },
    {
      key: "tingkat_gangguan",
      label: "Seberapa mengganggu aktivitas saya",
      value:
        story.tingkat_gangguan !== null
          ? `${story.tingkat_gangguan} dari 5, dinilai sendiri`
          : "",
      ratingScore: story.tingkat_gangguan ?? undefined,
    },
    {
      key: "yang_sudah_dicoba",
      label: "Yang sudah saya coba",
      value: story.yang_sudah_dicoba.trim(),
    },
    {
      key: "pertanyaan",
      label: "Pertanyaan yang ingin saya ajukan",
      value: story.pertanyaan.trim(),
    },
    {
      key: "kalimat_pembuka",
      label: "Kalimat pembuka",
      value: story.kalimat_pembuka.trim(),
      boxed: true,
    },
  ];

  return raw.filter((item) => selection[item.key] && item.value.length > 0);
}

/**
 * PRD v1.5 F4 — Opsi Handover 2: Membuka tautan wa.me dengan draf pesan siap kirim
 * berdasarkan bagian Lembar Cerita yang diaktifkan.
 * Tanpa `phone`, WhatsApp membuka pemilih kontak sehingga PENGGUNA sendiri yang memilih
 * penerimanya (tidak ada nomor bawaan yang bisa salah sasaran).
 */
export function buildStoryWhatsAppUrl(
  story: StorySheet,
  selection: StorySectionSelection,
  phone?: string | null,
  serviceName: string = "Layanan Konseling",
): string {
  const sections = buildPrintableSections(story, selection);
  const lines: string[] = [
    `Halo ${serviceName}, saya ingin menjadwalkan sesi konseling. Berikut ringkasan Lembar Pengantar Cerita saya:`,
    "",
  ];

  for (let idx = 0; idx < sections.length; idx += 1) {
    const sec = sections[idx];
    lines.push(`*${idx + 1}. ${sec.label}:*`);
    lines.push(sec.value);
    lines.push("");
  }

  lines.push("_(Disiapkan mandiri melalui LIRA (A Little Light Along the Way) · Bukan diagnosis medis)_");

  const text = encodeURIComponent(lines.join("\n"));
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) {
    return `https://wa.me/?text=${text}`;
  }
  const normalizedPhone = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits;

  return `https://wa.me/${normalizedPhone}?text=${text}`;
}

/**
 * Membuat dan mengunduh PDF A4 sepenuhnya di sisi klien, dengan import
 * dinamis supaya jsPDF tidak ikut bundel awal (DESIGN 13).
 * Menyematkan Plus Jakarta Sans bobot 400, 600, dan 700 (DESIGN 14).
 */
export async function downloadStorySheetPdf(
  story: StorySheet,
  selection: StorySectionSelection,
): Promise<void> {
  const [{ jsPDF }, fontBundle] = await Promise.all([
    import("jspdf"),
    loadPlusJakartaSansBundle(),
  ]);

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const fontFamily = registerDocumentFonts(doc, fontBundle);
  const usingCustomFont = fontBundle !== null;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  const footerY = pageHeight - 14;

  let y = 24;

  const setBodyFont = () => {
    doc.setFont(fontFamily.regular, "normal");
  };
  const setHeadingFont = () => {
    if (usingCustomFont) {
      doc.setFont(fontFamily.semibold, "normal");
    } else {
      doc.setFont(fontFamily.bold, "bold");
    }
  };
  const setTitleFont = () => {
    doc.setFont(fontFamily.bold, "bold");
  };

  const drawFooter = () => {
    doc.setDrawColor(...PAPER.rule);
    doc.setLineWidth(0.2);
    doc.line(margin, footerY - 5, pageWidth - margin, footerY - 5);
    setBodyFont();
    doc.setFontSize(8.5);
    doc.setTextColor(...PAPER.muted);
    doc.text(
      "Dibuat oleh pengguna dengan bantuan alat bantu. Bukan hasil diagnosis.",
      margin,
      footerY,
    );
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > footerY - 10) {
      drawFooter();
      doc.addPage();
      y = 24;
    }
  };

  // Judul dokumen (20 pt, Warm Editorial Paper Header)
  setTitleFont();
  doc.setFontSize(20);
  doc.setTextColor(...PAPER.accent);
  doc.text("Lembar Pengantar Cerita", margin, y);
  y += 6.5;

  setBodyFont();
  doc.setFontSize(9.5);
  doc.setTextColor(...PAPER.muted);
  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
  }).format(new Date());
  doc.text(
    `Disiapkan melalui LIRA (A Little Light Along the Way) · Dokumen anonim mandiri · ${dateLabel}`,
    margin,
    y,
  );
  y += 4;

  doc.setDrawColor(...PAPER.rule);
  doc.setLineWidth(0.35);
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;

  const sections = buildPrintableSections(story, selection);

  if (sections.length === 0) {
    setBodyFont();
    doc.setFontSize(11);
    doc.setTextColor(...PAPER.muted);
    doc.text("Belum ada bagian yang dipilih untuk dicetak.", margin, y);
  } else {
    for (let sIdx = 0; sIdx < sections.length; sIdx += 1) {
      const section = sections[sIdx];
      ensureSpace(22);

      // Judul bagian bernomor (13 pt, SemiBold 600)
      setHeadingFont();
      doc.setFontSize(13);
      doc.setTextColor(...PAPER.accent);
      doc.text(`${sIdx + 1}. ${section.label}`, margin, y);
      y += 6;

      if (section.ratingScore !== undefined) {
        // Skala 1-5 sebagai lima titik terisi sebagian + angkanya (DESIGN 14)
        const dotRadius = 1.6;
        const dotGap = 4.8;
        const centerY = y - 1.2;

        doc.setDrawColor(...PAPER.accent);
        doc.setFillColor(...PAPER.accent);
        doc.setLineWidth(0.35);

        for (let i = 1; i <= 5; i += 1) {
          const cx = margin + dotRadius + (i - 1) * dotGap;
          if (i <= section.ratingScore) {
            doc.circle(cx, centerY, dotRadius, "FD");
          } else {
            doc.circle(cx, centerY, dotRadius, "S");
          }
        }

        setBodyFont();
        doc.setFontSize(11);
        doc.setTextColor(...PAPER.text);
        doc.text(section.value, margin + 5 * dotGap + 3, y);
        y += 10;
        continue;
      }

      setBodyFont();
      doc.setFontSize(11);
      doc.setTextColor(...PAPER.text);

      if (section.boxed) {
        // Kalimat pembuka dalam kotak tipis (DESIGN 14)
        const paddingX = 4;
        const paddingY = 4;
        const lines = doc.splitTextToSize(
          section.value,
          contentWidth - paddingX * 2,
        ) as string[];
        const lineHeight = 5.4;
        const boxHeight = lines.length * lineHeight + paddingY * 2;
        ensureSpace(boxHeight + 6);

        const boxTop = y - 3.8;
        doc.setDrawColor(...PAPER.muted);
        doc.setLineWidth(0.3);
        doc.roundedRect(margin, boxTop, contentWidth, boxHeight, 2, 2, "S");

        let lineY = boxTop + paddingY + 3.5;
        for (const line of lines) {
          doc.text(line, margin + paddingX, lineY);
          lineY += lineHeight;
        }
        y = boxTop + boxHeight + 7;
        continue;
      }

      const textX = section.quote ? margin + 4 : margin;
      const lines = doc.splitTextToSize(
        section.value,
        section.quote ? contentWidth - 8 : contentWidth,
      ) as string[];
      const lineHeight = 5.4;

      if (section.quote) {
        doc.setDrawColor(...PAPER.accent);
        doc.setLineWidth(0.6);
        let segmentStartY = y - 3.6;

        for (let idx = 0; idx < lines.length; idx += 1) {
          if (y + 8 > footerY - 10) {
            doc.line(margin, segmentStartY, margin, y - 2);
            drawFooter();
            doc.addPage();
            y = 24;
            segmentStartY = y - 3.6;
          }
          doc.text(lines[idx], textX, y);
          y += lineHeight;
        }
        doc.line(margin, segmentStartY, margin, y - 2);
      } else {
        for (const line of lines) {
          ensureSpace(8);
          doc.text(line, textX, y);
          y += lineHeight;
        }
      }

      y += 6;
    }
  }

  drawFooter();

  doc.save("lembar-cerita.pdf");
}

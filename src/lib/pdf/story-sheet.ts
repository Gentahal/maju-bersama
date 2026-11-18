import type {
  StorySectionSelection,
  StorySheet,
} from "@/lib/schemas/story";

/**
 * DESIGN 14 — Lembar Cerita memakai tema kertas (5.3), bukan tema gelap,
 * karena ini satu-satunya keluaran yang dibawa pengguna keluar aplikasi.
 * Suara orang pertama, karena dibaca konselor.
 */

const PAPER = {
  text: [11, 34, 54] as const,
  muted: [74, 101, 119] as const,
  accent: [22, 76, 105] as const,
  rule: [205, 218, 226] as const,
};

interface SheetSection {
  key: keyof StorySheet;
  label: string;
  value: string;
  quote?: boolean;
}

function buildPrintableSections(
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
          ? `${"●".repeat(story.tingkat_gangguan)}${"○".repeat(5 - story.tingkat_gangguan)}  ${story.tingkat_gangguan} dari 5, dinilai sendiri`
          : "",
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
    },
  ];

  return raw.filter((item) => selection[item.key] && item.value.length > 0);
}

/**
 * Membuat dan mengunduh PDF A4 sepenuhnya di sisi klien, dengan import
 * dinamis supaya jsPDF tidak ikut bundel awal (DESIGN 13).
 */
export async function downloadStorySheetPdf(
  story: StorySheet,
  selection: StorySectionSelection,
): Promise<void> {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  const footerY = pageHeight - 14;

  let y = 24;

  const drawFooter = () => {
    doc.setDrawColor(...PAPER.rule);
    doc.setLineWidth(0.2);
    doc.line(margin, footerY - 5, pageWidth - margin, footerY - 5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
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

  // Judul dokumen
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...PAPER.accent);
  doc.text("Lembar Cerita", margin, y);
  y += 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...PAPER.muted);
  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
  }).format(new Date());
  doc.text(dateLabel, margin, y);
  y += 4;

  doc.setDrawColor(...PAPER.rule);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;

  const sections = buildPrintableSections(story, selection);

  if (sections.length === 0) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(11);
    doc.setTextColor(...PAPER.muted);
    doc.text("Belum ada bagian yang dipilih untuk dicetak.", margin, y);
  } else {
    for (const section of sections) {
      ensureSpace(24);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...PAPER.accent);
      doc.text(section.label, margin, y);
      y += 6;

      const textX = section.quote ? margin + 4 : margin;

      if (section.quote) {
        const lines = doc.splitTextToSize(
          section.value,
          contentWidth - 4,
        ) as string[];
        const blockHeight = lines.length * 5.4 + 3;
        doc.setDrawColor(...PAPER.accent);
        doc.setLineWidth(0.6);
        doc.line(margin, y - 4, margin, y - 4 + blockHeight);
      }

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(...PAPER.text);

      const lines = doc.splitTextToSize(
        section.value,
        section.quote ? contentWidth - 8 : contentWidth,
      ) as string[];

      for (const line of lines) {
        ensureSpace(8);
        doc.text(line, textX, y);
        y += 5.4;
      }

      y += 6;
    }
  }

  drawFooter();

  doc.save("lembar-cerita.pdf");
}

import type {
  StorySectionSelection,
  StorySheet,
} from "@/lib/schemas/story";

interface SheetSection {
  key: keyof StorySheet;
  label: string;
  value: string;
}

function buildPrintableSections(
  story: StorySheet,
  selection: StorySectionSelection,
): SheetSection[] {
  const raw: SheetSection[] = [
    {
      key: "kalimat_pembuka",
      label: "Kalimat Pembuka Siap Pakai",
      value: story.kalimat_pembuka.trim(),
    },
    {
      key: "perasaan",
      label: "Apa yang Dirasakan",
      value: story.perasaan.trim(),
    },
    {
      key: "durasi",
      label: "Sejak Kapan Dirasakan",
      value: story.durasi.trim(),
    },
    {
      key: "pemicu",
      label: "Pemicu atau Situasi Terkait",
      value: story.pemicu.trim(),
    },
    {
      key: "tingkat_gangguan",
      label: "Seberapa Mengganggu Aktivitas (Penilaian Diri)",
      value:
        story.tingkat_gangguan !== null
          ? `${story.tingkat_gangguan} dari 5`
          : "",
    },
    {
      key: "yang_sudah_dicoba",
      label: "Hal yang Sudah Dicoba",
      value: story.yang_sudah_dicoba.trim(),
    },
    {
      key: "pertanyaan",
      label: "Pertanyaan untuk Konselor / Psikolog",
      value: story.pertanyaan.trim(),
    },
  ];

  return raw.filter((item) => selection[item.key] && item.value.length > 0);
}

/**
 * Generates and downloads an A4 PDF strictly on the client side using dynamic import
 * so jsPDF is excluded from initial page bundles (PRD F4 & Section 9.1).
 */
export async function downloadStorySheetPdf(
  story: StorySheet,
  selection: StorySectionSelection,
): Promise<void> {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  let y = 22;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 24) {
      doc.addPage();
      y = 22;
    }
  };

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text("Lembar Persiapan Cerita Konseling", margin, y);
  y += 7;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    "Disiapkan untuk membantu memulai percakapan dengan konselor atau psikolog",
    margin,
    y,
  );
  y += 5;

  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
  }).format(new Date());
  doc.text(`Tanggal penyusunan: ${dateLabel}`, margin, y);
  y += 6;

  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 9;

  const sections = buildPrintableSections(story, selection);

  if (sections.length === 0) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(11);
    doc.setTextColor(71, 85, 105);
    doc.text(
      "Belum ada bagian cerita yang dipilih untuk dicetak.",
      margin,
      y,
    );
  } else {
    for (const section of sections) {
      ensureSpace(22);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(12, 74, 110);
      doc.text(section.label, margin, y);
      y += 5.5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);

      const lines = doc.splitTextToSize(section.value, contentWidth) as string[];
      for (const line of lines) {
        ensureSpace(7);
        doc.text(line, margin, y);
        y += 5.5;
      }

      y += 5;
    }
  }

  // Non-clinical footer disclaimer on last page (PRD F4)
  const footerY = pageHeight - 14;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, footerY - 5, pageWidth - margin, footerY - 5);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Catatan: Dokumen ini dibuat oleh pengguna dengan alat bantu Jembatan Curhat, bukan hasil diagnosis atau penilaian klinis.",
    margin,
    footerY,
  );

  doc.save("lembar-cerita-jembatan-curhat.pdf");
}

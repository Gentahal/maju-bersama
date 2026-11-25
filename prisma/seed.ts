import { scryptSync } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_DEMO_PASSWORD = "DemoJembatan2027!";
const DEMO_FIXED_SALT = "jc2027demosalt01";

function hashPassword(password: string, salt: string = DEMO_FIXED_SALT): string {
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

function readJsonFile<T>(relPath: string): T {
  const fullPath = path.join(process.cwd(), relPath);
  return JSON.parse(fs.readFileSync(fullPath, "utf-8")) as T;
}

async function main() {
  console.log("🌱 Memulai proses seeding database Neon PostgreSQL...");

  const crisisKeywordsData = readJsonFile<{
    explicit: string[];
    ambiguous: string[];
  }>("src/data/crisis-keywords.json");
  const selfCareStepsData = readJsonFile<unknown[]>("src/data/self-care-steps.json");
  const servicesData = readJsonFile<{
    services: Array<{
      id: string;
      nama: string;
      jenis: string;
      alamat: string;
      kota: string;
      biaya: string;
      mode: string;
      kebutuhan: string[];
      kontak: string | null;
      whatsapp: string | null;
      url: string | null;
      jam: string;
      catatan: string;
      sumber: string;
      tanggal_verifikasi: string;
      status_verifikasi: string;
    }>;
  }>("src/data/services.json");

  const now = new Date();
  const daysAgo = (d: number) =>
    new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const demoHash = hashPassword(DEFAULT_DEMO_PASSWORD, DEMO_FIXED_SALT);

  // 1. Seed Users — tanpa mode tamu: semua akses lewat akun.
  //    Email memakai domain cadangan .test (RFC 2606) agar tidak mengenai email sungguhan.
  //    Kata sandi semua akun demo: DEFAULT_DEMO_PASSWORD (dicantumkan di README untuk juri).
  const student = (id: string, email: string, name: string, createdDaysAgo: number) => ({
    id,
    email,
    name,
    role: "STUDENT" as const,
    faculty: "Pengguna Umum",
    passwordHash: demoHash,
    consentAt: daysAgo(createdDaysAgo),
    createdAt: daysAgo(createdDaysAgo),
  });
  const counselor = (id: string, email: string, name: string) => ({
    id,
    email,
    name,
    role: "COUNSELOR" as const,
    faculty: "Psikolog & Konselor Profesional (profil simulasi)",
    passwordHash: demoHash,
    consentAt: null,
    createdAt: daysAgo(60),
  });
  const users = [
    // Pengguna (STUDENT)
    student("usr-demo-student", "raka@lira.test", "Raka Putra", 30),
    student("usr-student-2", "alya@lira.test", "Alya (Nama Panggilan)", 21),
    student("usr-student-3", "dimas@lira.test", "Dimas (Samaran)", 14),
    student("usr-student-4", "nadya@lira.test", "Nadya", 7),
    // Psikolog/Konselor — terhubung ke profil di src/data/counselors.json (userId)
    counselor("usr-demo-counselor", "nadia.kusuma@lira.test", "Nadia Kusuma, M.Psi., Psikolog"),
    counselor("usr-counselor-bima", "bima.pratama@lira.test", "Bima Pratama, M.Psi., Psikolog"),
    counselor("usr-counselor-sari", "sari.wulandari@lira.test", "Sari Wulandari, S.Psi., M.Pd., Konselor"),
    counselor("usr-counselor-rahmat", "rahmat.hidayat@lira.test", "Rahmat Hidayat, M.Psi., Psikolog"),
    // Admin layanan
    {
      id: "usr-demo-admin",
      email: "admin@lira.test",
      name: "Admin Layanan LIRA",
      role: "ADMIN" as const,
      faculty: "Tim Pengelola Layanan",
      passwordHash: demoHash,
      consentAt: null,
      createdAt: daysAgo(90),
    },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { id: u.id },
      update: {
        email: u.email,
        name: u.name,
        role: u.role,
        faculty: u.faculty,
        passwordHash: u.passwordHash,
        consentAt: u.consentAt,
      },
      create: u,
    });
  }
  console.log(`✔ ${users.length} akun di-seed (4 pengguna, 4 psikolog/konselor, 1 admin).`);
  console.log(`  Kata sandi demo: ${DEFAULT_DEMO_PASSWORD}`);

  // 2. Seed CheckIns
  const checkIns = [
    {
      id: "chk-1",
      userId: "usr-demo-student",
      moodScore: 4,
      energyScore: 4,
      triggers: ["Pekerjaan / Studi"],
      shortNote: "Mulai menyicil pekerjaan yang sempat tertunda.",
      createdAt: daysAgo(5),
    },
    {
      id: "chk-2",
      userId: "usr-demo-student",
      moodScore: 3,
      energyScore: 3,
      triggers: ["Pekerjaan / Studi", "Tidur"],
      shortNote: "Tidur baru jam 2 pagi karena lembur menyelesaikan target.",
      createdAt: daysAgo(4),
    },
    {
      id: "chk-3",
      userId: "usr-demo-student",
      moodScore: 2,
      energyScore: 2,
      triggers: ["Pekerjaan / Studi", "Tidur", "Keuangan"],
      shortNote: "Rabu terasa berat, kepala penuh memikirkan tenggat dan tagihan.",
      createdAt: daysAgo(3),
    },
    {
      id: "chk-4",
      userId: "usr-demo-student",
      moodScore: 3,
      energyScore: 2,
      triggers: ["Tidur", "Relasi"],
      shortNote: "Mencoba teknik napas 4-4-4 sebelum tidur.",
      createdAt: daysAgo(2),
    },
    {
      id: "chk-5",
      userId: "usr-demo-student",
      moodScore: 3,
      energyScore: 3,
      triggers: ["Pekerjaan / Studi"],
      shortNote: "Sudah menyusun lembar cerita untuk dibawa ke sesi konseling.",
      createdAt: daysAgo(1),
    },
    {
      id: "chk-6",
      userId: "usr-student-2",
      moodScore: 2,
      energyScore: 2,
      triggers: ["Keluarga", "Pekerjaan / Studi"],
      shortNote: null,
      createdAt: daysAgo(2),
    },
    {
      id: "chk-7",
      userId: "usr-student-3",
      moodScore: 2,
      energyScore: 1,
      triggers: ["Tidur", "Pekerjaan / Studi", "Keuangan"],
      shortNote: null,
      createdAt: daysAgo(1),
    },
  ];

  for (const c of checkIns) {
    await prisma.checkIn.upsert({
      where: { id: c.id },
      update: {
        moodScore: c.moodScore,
        energyScore: c.energyScore,
        triggers: c.triggers,
        shortNote: c.shortNote,
      },
      create: c,
    });
  }
  console.log(`✔ ${checkIns.length} data check-in harian pengguna di-seed.`);

  // 3. Seed CaseTickets
  const tickets = [
    {
      id: "TCK-2026-0101",
      studentId: "usr-student-3",
      studentAlias: "Dimas (Samaran)",
      studentFaculty: "Pengguna Umum",
      counselorId: "usr-demo-counselor",
      counselorProfileId: "sim-nadia-kusuma",
      consultMode: "daring",
      aiTriageLevel: "KRISIS" as const,
      finalTriageLevel: "KRISIS" as const,
      isOverridden: false,
      storySheetJson: {
        perasaan:
          "Merasa sangat putus asa, tidak sanggup lagi menghadapi tekanan bulan ini, dan sempat terpikir ingin mengakhiri semuanya karena takut mengecewakan keluarga.",
        durasi: "Hampir 1 bulan terakhir, memburuk 3 hari ini",
        pemicu:
          "Evaluasi proyek kerja menurun drastis dan tekanan biaya bulanan menumpuk",
        tingkat_gangguan: 5,
        yang_sudah_dicoba:
          "Mengurung diri di kamar dan mematikan notifikasi ponsel",
        pertanyaan:
          "Bagaimana supaya pikiran ingin menyerah ini berhenti dan saya bisa bicara dengan aman?",
        kalimat_pembuka:
          "Saya sedang merasa tidak aman dengan pikiran saya sendiri dan butuh pertolongan segera.",
      },
      allowRawTranscript: true,
      rawTranscriptJson: [
        {
          role: "user",
          content:
            "Target proyekku berantakan dan tekanan biaya bulanan menumpuk. Rasanya buntu sekali sebulan ini.",
        },
        {
          role: "assistant",
          content:
            "Terima kasih sudah berbagi. Kedengarannya beban pekerjaan dan biaya bulanan datang bersamaan. Seberapa besar hal ini mengganggu aktivitas harianmu (skala 1-5)?",
        },
        {
          role: "user",
          content:
            "Skala 5. Tiga hari ini aku mengurung diri di kamar dan sempat terpikir tidak sanggup lagi melanjutkan semuanya.",
        },
      ],
      status: "DITINJAU" as const,
      counselorNotes:
        "Prioritas utama: sudah dihubungi via kontak darurat & dijadwalkan pendampingan segera bersama psikolog klinis.",
      createdAt: daysAgo(1),
    },
    {
      id: "TCK-2026-0102",
      studentId: "usr-demo-student",
      studentAlias: "Raka (Samaran)",
      studentFaculty: "Pengguna Umum",
      counselorId: "usr-demo-counselor",
      counselorProfileId: "sim-nadia-kusuma",
      consultMode: "luring",
      aiTriageLevel: "PROFESIONAL" as const,
      finalTriageLevel: "PROFESIONAL" as const,
      isOverridden: false,
      storySheetJson: {
        perasaan:
          "Merasa sangat lelah secara fisik dan mental, cemas terus-menerus setiap membuka laptop untuk bekerja, dan dada terasa sesak saat malam.",
        durasi: "Sekitar 3 minggu terakhir sejak tenggat proyek besar",
        pemicu:
          "Ekspektasi tinggi terhadap target pekerjaan dan pola tidur yang berantakan",
        tingkat_gangguan: 4,
        yang_sudah_dicoba:
          "Mencoba teknik Pomodoro 25/5 dan latihan napas kotak, tetapi masih sulit tidur",
        pertanyaan:
          "Bagaimana cara mengelola rasa takut gagal saat evaluasi kerja dan mengatur ritme tidur?",
        kalimat_pembuka:
          "Aku bingung mulai dari mana, tapi tiga minggu ini aku sulit tidur setiap memikirkan beban pekerjaanku.",
      },
      allowRawTranscript: false,
      rawTranscriptJson: undefined,
      status: "DIJADWALKAN" as const,
      counselorNotes:
        "Sesi konseling perdana bersama psikolog dijadwalkan Kamis pukul 13.30 WIB (daring / tatap muka sesuai pilihan pengguna).",
      createdAt: daysAgo(2),
    },
    {
      id: "TCK-2026-0103",
      studentId: "usr-student-2",
      studentAlias: "Alya (Nama Panggilan)",
      studentFaculty: "Pengguna Umum",
      counselorId: null,
      counselorProfileId: null,
      consultMode: "daring",
      aiTriageLevel: "RINGAN" as const,
      finalTriageLevel: "PROFESIONAL" as const,
      isOverridden: true,
      storySheetJson: {
        perasaan:
          "Kewalahan membagi waktu antara tuntutan pekerjaan kreatif dan ekspektasi keluarga di rumah.",
        durasi: "2 minggu terakhir",
        pemicu: "Konflik komunikasi dengan keluarga dan tenggat proyek klien",
        tingkat_gangguan: 3,
        yang_sudah_dicoba: "Menulis 3 prioritas harian dan bercerita ke teman",
        pertanyaan:
          "Bagaimana menetapkan batas yang sehat dengan keluarga tanpa merasa bersalah?",
        kalimat_pembuka:
          "Saya ingin belajar cara berkomunikasi dengan keluarga soal beban aktivitas harian saya.",
      },
      allowRawTranscript: false,
      rawTranscriptJson: undefined,
      status: "BARU" as const,
      counselorNotes:
        "Di-upgrade ke Perlu Dukungan Profesional karena pemicu keluarga sudah berlangsung 2 minggu.",
      createdAt: daysAgo(1),
    },
  ];

  for (const t of tickets) {
    await prisma.caseTicket.upsert({
      where: { id: t.id },
      update: {
        studentAlias: t.studentAlias,
        studentFaculty: t.studentFaculty,
        counselorId: t.counselorId,
        aiTriageLevel: t.aiTriageLevel,
        finalTriageLevel: t.finalTriageLevel,
        isOverridden: t.isOverridden,
        storySheetJson: t.storySheetJson,
        allowRawTranscript: t.allowRawTranscript,
        rawTranscriptJson: t.rawTranscriptJson,
        status: t.status,
        counselorNotes: t.counselorNotes,
        counselorProfileId: t.counselorProfileId,
        consultMode: t.consultMode,
      },
      create: t,
    });
  }
  console.log(`✔ ${tickets.length} tiket konseling Service Desk di-seed.`);

  // 4. Seed PolicyConfig
  await prisma.policyConfig.upsert({
    where: { id: "pol-v1-4" },
    update: {
      version: "v1.5-reviewed",
      reviewerName: "Tim Psikolog Klinis & Konselor Profesional LIRA",
      reviewedAt: new Date("2026-11-21T00:00:00.000Z"),
      explicitCrisis: crisisKeywordsData.explicit,
      ambiguousCrisis: crisisKeywordsData.ambiguous,
      selfCareLibrary: selfCareStepsData as object,
      isActive: true,
    },
    create: {
      id: "pol-v1-4",
      version: "v1.5-reviewed",
      reviewerName: "Tim Psikolog Klinis & Konselor Profesional LIRA",
      reviewedAt: new Date("2026-11-21T00:00:00.000Z"),
      explicitCrisis: crisisKeywordsData.explicit,
      ambiguousCrisis: crisisKeywordsData.ambiguous,
      selfCareLibrary: selfCareStepsData as object,
      isActive: true,
    },
  });
  console.log("✔ PolicyConfig aktif (pol-v1-4 / v1.5-reviewed) di-seed.");

  // 5. Seed ServiceDirectoryEntry (12 Layanan Bandung Raya & Nasional)
  for (const svc of servicesData.services) {
    await prisma.serviceDirectoryEntry.upsert({
      where: { id: svc.id },
      update: {
        nama: svc.nama,
        jenis: svc.jenis,
        alamat: svc.alamat,
        kota: svc.kota,
        biaya: svc.biaya,
        mode: svc.mode,
        kebutuhan: svc.kebutuhan,
        kontak: svc.kontak,
        whatsapp: svc.whatsapp,
        url: svc.url,
        jam: svc.jam,
        catatan: svc.catatan,
        sumber: svc.sumber,
        tanggalVerifikasi: svc.tanggal_verifikasi,
        statusVerifikasi: svc.status_verifikasi,
      },
      create: {
        id: svc.id,
        nama: svc.nama,
        jenis: svc.jenis,
        alamat: svc.alamat,
        kota: svc.kota,
        biaya: svc.biaya,
        mode: svc.mode,
        kebutuhan: svc.kebutuhan,
        kontak: svc.kontak,
        whatsapp: svc.whatsapp,
        url: svc.url,
        jam: svc.jam,
        catatan: svc.catatan,
        sumber: svc.sumber,
        tanggalVerifikasi: svc.tanggal_verifikasi,
        statusVerifikasi: svc.status_verifikasi,
      },
    });
  }
  console.log(
    `✔ ${servicesData.services.length} entri direktori layanan Bandung Raya & Nasional di-seed.`,
  );

  console.log("🎉 Seeding database Neon PostgreSQL selesai!");
}

main()
  .catch((err) => {
    console.error("❌ Gagal menjalankan seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

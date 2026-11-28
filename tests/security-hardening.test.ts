import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  authenticateConnectedUser,
  createCaseTicket,
  DEFAULT_DEMO_PASSWORD,
  DEMO_ACCOUNTS,
  findOrCreateGoogleUser,
  listCaseTickets,
  registerConnectedUser,
  resetConnectedStoreForTests,
} from "@/lib/db/connected-store";
import {
  createSessionToken,
  getSessionUserFromRequest,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  verifySessionToken,
} from "@/lib/auth/session";
import { resolveTicketTriageLevels } from "@/lib/triage/ticket-level";
import { buildStoryWhatsAppUrl } from "@/lib/pdf/story-sheet";
import {
  DEFAULT_STORY_SELECTION,
  DEFAULT_STORY_SHEET,
} from "@/lib/schemas/story";
import servicesData from "@/data/services.json";

function requestWith(headers: Record<string, string>): NextRequest {
  return new NextRequest("http://localhost/api/tickets", { headers });
}

describe("K1 — sesi bertanda tangan", () => {
  beforeEach(() => {
    process.env.DEMO_LOGIN_ENABLED = "true"; // dipakai tes yang membuat akun demo
    resetConnectedStoreForTests();
  });

  it("menerima token valid dan menolak token yang diubah atau kedaluwarsa", () => {
    const token = createSessionToken("usr-demo-student", "STUDENT");
    expect(verifySessionToken(token)).toEqual({
      userId: "usr-demo-student",
      role: "STUDENT",
    });

    const forged = token.replace("usr-demo-student", "usr-demo-admin");
    expect(verifySessionToken(forged)).toBeNull();
    // Peran di token tidak bisa dinaikkan tanpa merusak tanda tangan
    expect(verifySessionToken(token.replace(".STUDENT.", ".ADMIN."))).toBeNull();
    expect(verifySessionToken("usr-demo-admin")).toBeNull();

    const expiredAt = Date.now() + (SESSION_MAX_AGE_SECONDS + 1) * 1000;
    expect(verifySessionToken(token, expiredAt)).toBeNull();
  });

  it("tidak menerima ID mentah di cookie maupun header x-jc-user-id", async () => {
    const adminId = DEMO_ACCOUNTS.ADMIN.id;
    expect(
      await getSessionUserFromRequest(requestWith({ "x-jc-user-id": adminId })),
    ).toBeNull();
    expect(
      await getSessionUserFromRequest(
        requestWith({ cookie: `${SESSION_COOKIE_NAME}=${adminId}` }),
      ),
    ).toBeNull();

    // Pastikan akun demo admin ada, lalu cookie bertanda tangan diterima
    await authenticateConnectedUser({ role: "ADMIN" });
    const signed = createSessionToken(adminId, "ADMIN");
    const user = await getSessionUserFromRequest(
      requestWith({ cookie: `${SESSION_COOKIE_NAME}=${signed}` }),
    );
    expect(user?.role).toBe("ADMIN");
  });
});

describe("K2 & K3 — login email & pembatasan peran", () => {
  beforeEach(() => resetConnectedStoreForTests());

  it("menolak login email tanpa kata sandi atau dengan kata sandi salah", async () => {
    const email = DEMO_ACCOUNTS.COUNSELOR.email;
    expect((await authenticateConnectedUser({ email })).ok).toBe(false);
    expect(
      (await authenticateConnectedUser({ email, password: "salah-sekali" })).ok,
    ).toBe(false);
    expect(
      (await authenticateConnectedUser({ email, password: DEFAULT_DEMO_PASSWORD }))
        .ok,
    ).toBe(true);
  });

  it("email yang belum terdaftar tidak otomatis dibuatkan akun saat login", async () => {
    const result = await authenticateConnectedUser({
      email: "belum.ada@contoh.lira.test",
      password: "KataSandiPanjang1",
    });
    expect(result.ok).toBe(false);
  });
});

describe("Registrasi & Google — tanpa mode tamu", () => {
  beforeEach(() => resetConnectedStoreForTests());

  it("registrasi selalu membuat Pengguna, menolak sandi lemah, dan pesan duplikat generik", async () => {
    const weak = await registerConnectedUser({
      email: "baru@contoh.lira.test",
      password: "123",
      name: "Baru",
    });
    expect(weak.ok).toBe(false);

    const created = await registerConnectedUser({
      email: "Penyusup@Contoh.lira.test",
      password: "KataSandiPanjang1",
      name: "Samaran",
    });
    expect(created.ok && created.user.role).toBe("STUDENT");

    const dup = await registerConnectedUser({
      email: DEMO_ACCOUNTS.COUNSELOR.email,
      password: "KataSandiPanjang1",
      name: "Coba",
    });
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.message).not.toMatch(/psikolog|konselor|sudah dipakai/i);

    const login = await authenticateConnectedUser({
      email: "penyusup@contoh.lira.test",
      password: "KataSandiPanjang1",
    });
    expect(login.ok).toBe(true);
  });

  it("akun pengguna terisolasi: tidak saling melihat tiket", async () => {
    const a = await registerConnectedUser({
      email: "a@contoh.lira.test",
      password: "KataSandiPanjang1",
      name: "A",
    });
    const b = await registerConnectedUser({
      email: "b@contoh.lira.test",
      password: "KataSandiPanjang1",
      name: "B",
    });
    if (!a.ok || !b.ok) throw new Error("registrasi gagal");
    expect(a.user.id).not.toBe(b.user.id);

    await createCaseTicket({
      studentId: a.user.id,
      aiTriageLevel: "PROFESIONAL",
      storySheetJson: { ...DEFAULT_STORY_SHEET, perasaan: "Cerita rahasia A" },
    });
    expect(await listCaseTickets({ studentId: b.user.id })).toHaveLength(0);
    expect(await listCaseTickets({ studentId: a.user.id })).toHaveLength(1);
  });

  it("Google: tolak email belum terverifikasi, minta persetujuan untuk akun baru, tautkan akun lama", async () => {
    const base = { sub: "g-123", email: "baru.google@contoh.lira.test", name: "G" };
    expect(
      await findOrCreateGoogleUser({ ...base, emailVerified: false, consentGiven: true }),
    ).toEqual({ ok: false, reason: "EMAIL_NOT_VERIFIED" });
    expect(
      await findOrCreateGoogleUser({ ...base, emailVerified: true, consentGiven: false }),
    ).toEqual({ ok: false, reason: "NEEDS_CONSENT" });

    const created = await findOrCreateGoogleUser({
      ...base,
      emailVerified: true,
      consentGiven: true,
    });
    expect(created.ok && created.created).toBe(true);
    expect(created.ok && created.user.role).toBe("STUDENT");

    // Login berikutnya lewat sub yang sama tanpa perlu persetujuan ulang
    const again = await findOrCreateGoogleUser({
      ...base,
      emailVerified: true,
      consentGiven: false,
    });
    expect(again.ok && again.user.id).toBe(created.ok && created.user.id);

    // Psikolog dengan email terdaftar ditautkan, perannya tetap
    const counselor = await findOrCreateGoogleUser({
      sub: "g-counselor",
      email: DEMO_ACCOUNTS.COUNSELOR.email,
      emailVerified: true,
      name: "Nadia",
      consentGiven: false,
    });
    expect(counselor.ok && counselor.user.role).toBe("COUNSELOR");
    expect(counselor.ok && counselor.created).toBe(false);
  });
});

describe("K5 — level tiket ditentukan server dan tidak pernah turun", () => {
  const sheet = { ...DEFAULT_STORY_SHEET, perasaan: "Capek dengan pekerjaan." };

  it("tiket KRISIS tetap KRISIS, RINGAN dinaikkan ke PROFESIONAL", () => {
    expect(
      resolveTicketTriageLevels({ clientAiLevel: "KRISIS", storySheet: sheet }),
    ).toEqual({ aiLevel: "KRISIS", finalLevel: "KRISIS" });
    expect(
      resolveTicketTriageLevels({ clientAiLevel: "RINGAN", storySheet: sheet }),
    ).toEqual({ aiLevel: "RINGAN", finalLevel: "PROFESIONAL" });
  });

  it("menaikkan ke KRISIS dari sinyal sesi atau isi cerita/transkrip walau klien mengirim RINGAN", () => {
    expect(
      resolveTicketTriageLevels({
        clientAiLevel: "RINGAN",
        sessionCrisisSignal: "explicit",
        storySheet: sheet,
      }).finalLevel,
    ).toBe("KRISIS");
    expect(
      resolveTicketTriageLevels({
        clientAiLevel: "RINGAN",
        storySheet: { ...sheet, perasaan: "Aku ingin bunuh diri." },
      }).finalLevel,
    ).toBe("KRISIS");
    expect(
      resolveTicketTriageLevels({
        clientAiLevel: "PROFESIONAL",
        storySheet: sheet,
        rawTranscript: [{ role: "user", content: "rasanya mau akhiri hidup" }],
      }).finalLevel,
    ).toBe("KRISIS");
  });
});

describe("K6 — tidak ada nomor WhatsApp bawaan", () => {
  it("tanpa nomor, tautan membuka pemilih kontak WhatsApp", () => {
    const url = buildStoryWhatsAppUrl(
      { ...DEFAULT_STORY_SHEET, perasaan: "Sulit tidur" },
      DEFAULT_STORY_SELECTION,
    );
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
  });

  it("direktori tidak memuat nomor placeholder", () => {
    const numbers = servicesData.services.flatMap((s) => [
      s.whatsapp ?? "",
      s.kontak ?? "",
    ]);
    expect(numbers).not.toContain("6281122334455");
    expect(numbers).not.toContain("6281223344556");
  });
});

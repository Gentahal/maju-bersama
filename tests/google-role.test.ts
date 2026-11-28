import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { decideGoogleRole, GOOGLE_ROLE_MESSAGES } from "@/lib/auth/google-role";
import { signTransient, verifyTransient } from "@/lib/auth/token";
import {
  createGoogleCounselorUser,
  findGoogleAccount,
  findOrCreateGoogleUser,
  resetConnectedStoreForTests,
} from "@/lib/db/connected-store";
import { CounselorRegisterSchema } from "@/lib/schemas/counselor-application";

beforeAll(() => {
  process.env.DATABASE_URL = "";
  process.env.VERCEL = "1";
});
afterEach(() => resetConnectedStoreForTests());

describe("Aturan satu peran per akun Google", () => {
  it("lamaran psikolog: akun pasien diblokir, psikolog masuk, belum ada -> lanjut isi lamaran", () => {
    const base = { as: "counselor", intent: "register" } as const;
    expect(decideGoogleRole({ ...base, existingRole: "STUDENT" })).toEqual({
      action: "block",
      error: "google_is_patient",
    });
    expect(decideGoogleRole({ ...base, existingRole: "ADMIN" })).toEqual({
      action: "block",
      error: "google_role_conflict",
    });
    expect(decideGoogleRole({ ...base, existingRole: "COUNSELOR" })).toEqual({ action: "proceed" });
    expect(decideGoogleRole({ ...base, existingRole: null })).toEqual({ action: "start_counselor_signup" });
  });

  it("daftar pengguna: akun psikolog/admin diblokir, pengguna dan akun baru lanjut", () => {
    const base = { as: "user", intent: "register" } as const;
    expect(decideGoogleRole({ ...base, existingRole: "COUNSELOR" })).toEqual({
      action: "block",
      error: "google_is_counselor",
    });
    expect(decideGoogleRole({ ...base, existingRole: "ADMIN" })).toEqual({
      action: "block",
      error: "google_role_conflict",
    });
    expect(decideGoogleRole({ ...base, existingRole: "STUDENT" })).toEqual({ action: "proceed" });
    expect(decideGoogleRole({ ...base, existingRole: null })).toEqual({ action: "proceed" });
  });

  it("halaman masuk netral peran: semua akun yang ada boleh masuk ke perannya", () => {
    for (const existingRole of ["STUDENT", "COUNSELOR", "ADMIN", null] as const) {
      expect(decideGoogleRole({ as: "user", intent: "login", existingRole })).toEqual({ action: "proceed" });
    }
  });

  it("setiap galat peran punya pesan yang menyebut kondisinya", () => {
    expect(GOOGLE_ROLE_MESSAGES.google_is_patient).toMatch(/sudah dipakai sebagai pengguna/);
    expect(GOOGLE_ROLE_MESSAGES.google_is_counselor).toMatch(/psikolog/);
  });
});

describe("Akun Google di penyimpanan", () => {
  const profile = { sub: "g-sub-uji-1", email: "Uji.Google@Example.com", name: "Uji" };

  it("findGoogleAccount mengenali akun pasien lewat email maupun sub tanpa menautkan apa pun", async () => {
    expect(await findGoogleAccount(profile)).toBeNull();
    const student = await findOrCreateGoogleUser({ ...profile, emailVerified: true, consentGiven: true });
    expect(student.ok && student.user.role).toBe("STUDENT");

    const byEmail = await findGoogleAccount({ sub: "sub-lain", email: "uji.google@example.com" });
    expect(byEmail?.role).toBe("STUDENT");
    const bySub = await findGoogleAccount({ sub: profile.sub, email: "lain@example.com" });
    expect(bySub?.role).toBe("STUDENT");
  });

  it("akun Google yang sudah jadi pasien tidak bisa dijadikan akun psikolog", async () => {
    await findOrCreateGoogleUser({ ...profile, emailVerified: true, consentGiven: true });
    const res = await createGoogleCounselorUser(profile);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.existing.role).toBe("STUDENT");
  });

  it("identitas Google baru dibuat sebagai psikolog tanpa kata sandi", async () => {
    const res = await createGoogleCounselorUser({ sub: "g-sub-uji-2", email: "mitra.baru@example.com", name: "Mitra" });
    expect(res.ok && res.user.role).toBe("COUNSELOR");
    expect(res.ok && res.user.hasPassword).toBeFalsy();
    expect((await findGoogleAccount({ sub: "g-sub-uji-2", email: "x@example.com" }))?.role).toBe("COUNSELOR");
  });
});

describe("Token identitas Google sementara", () => {
  it("valid selama berlaku dan menolak data yang diubah atau kedaluwarsa", () => {
    const token = signTransient({ sub: "s", email: "a@b.co", name: "A" }, 900, 1_000_000);
    expect(verifyTransient<{ email: string }>(token, 1_000_000 + 60_000)?.email).toBe("a@b.co");
    expect(verifyTransient(token, 1_000_000 + 901_000)).toBeNull();

    const [t, body, exp, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "s", email: "penyerang@x.co", name: "A" })).toString("base64url");
    expect(verifyTransient([t, forged, exp, sig].join("."), 1_000_000)).toBeNull();
    expect(body).not.toBe(forged);
    expect(verifyTransient("sampah", 1_000_000)).toBeNull();
  });
});

describe("Skema lamaran via Google", () => {
  const profileFields = {
    fullName: "Sinta Maharani",
    gelar: "M.Psi., Psikolog",
    profesi: "psikolog_klinis",
    strNumber: "STRPK-2026-123456",
    sippNumber: "SIPPK/0123/2026",
    sippExpiresAt: `${new Date().getFullYear() + 1}-06-30`,
    kota: "Bandung",
    mode: ["daring"],
    keahlian: ["studi"],
    name: "Sinta",
    ethicsConsent: true,
  };

  it("lewat Google tidak butuh email dan kata sandi; tanpa Google keduanya wajib", () => {
    expect(CounselorRegisterSchema.safeParse({ ...profileFields, viaGoogle: true }).success).toBe(true);
    expect(CounselorRegisterSchema.safeParse({ ...profileFields }).success).toBe(false);
    expect(
      CounselorRegisterSchema.safeParse({ ...profileFields, email: "a@b.co", password: "kata-sandi-aman-1" }).success,
    ).toBe(true);
  });
});

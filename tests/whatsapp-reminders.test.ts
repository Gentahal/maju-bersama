import { beforeEach, describe, expect, it } from "vitest";
import { maskPhone, normalizeIndonesianPhone } from "@/lib/whatsapp/phone";
import { buildFollowUpMessage, buildOtpMessage } from "@/lib/reminders/messages";
import {
  confirmPhoneVerification,
  createPhoneVerification,
  getReminderPreference,
  listDueFollowUps,
  markFollowUpSent,
  nextEveningWib,
  OTP_MAX_ATTEMPTS,
  removeReminderPhone,
  resetReminderStoreForTests,
  resumeFollowUp,
  scheduleFollowUp,
  setReminderEnabled,
} from "@/lib/reminders/store";
import { findTodayCheckIn, wibDateKey } from "@/lib/checkin/today";
import { useSessionStore } from "@/store/session-store";

const USER = "usr-test-1";
const PHONE = "6281234567890";

async function verifyPhone(userId = USER, phone = PHONE) {
  const created = await createPhoneVerification(userId, phone);
  if (!created.ok) throw new Error("OTP tidak dibuat");
  const result = await confirmPhoneVerification(userId, created.code);
  expect(result.ok).toBe(true);
}

describe("Nomor telepon", () => {
  it("menormalkan berbagai format nomor seluler Indonesia", () => {
    expect(normalizeIndonesianPhone("0812 3456 7890")).toBe("6281234567890");
    expect(normalizeIndonesianPhone("+62 812-3456-7890")).toBe("6281234567890");
    expect(normalizeIndonesianPhone("81234567890")).toBe("6281234567890");
    expect(normalizeIndonesianPhone("6281234567890")).toBe("6281234567890");
  });

  it("menolak nomor yang tidak masuk akal", () => {
    expect(normalizeIndonesianPhone("12345")).toBeNull();
    expect(normalizeIndonesianPhone("021 5551234")).toBeNull();
    expect(normalizeIndonesianPhone("+1 415 555 2671")).toBeNull();
    expect(normalizeIndonesianPhone("halo")).toBeNull();
  });

  it("menyamarkan nomor", () => {
    expect(maskPhone(PHONE)).toBe("+62 812-****-890");
  });
});

describe("OTP & preferensi pengingat", () => {
  beforeEach(() => resetReminderStoreForTests());

  it("verifikasi benar mengaktifkan pengingat dan mencatat persetujuan", async () => {
    await verifyPhone();
    const pref = await getReminderPreference(USER);
    expect(pref.phone).toBe(PHONE);
    expect(pref.enabled).toBe(true);
    expect(pref.consentAt).not.toBeNull();
    expect(pref.phoneVerifiedAt).not.toBeNull();
  });

  it("kode salah ditolak dan dibatasi jumlah percobaannya", async () => {
    const created = await createPhoneVerification(USER, PHONE);
    if (!created.ok) throw new Error("OTP tidak dibuat");
    const wrong = created.code === "000000" ? "111111" : "000000";
    for (let i = 0; i < OTP_MAX_ATTEMPTS; i += 1) {
      const r = await confirmPhoneVerification(USER, wrong);
      expect(r).toEqual({ ok: false, reason: "WRONG_CODE" });
    }
    // Setelah batas tercapai, kode yang benar pun tidak diterima.
    const blocked = await confirmPhoneVerification(USER, created.code);
    expect(blocked).toEqual({ ok: false, reason: "TOO_MANY_ATTEMPTS" });
    expect((await getReminderPreference(USER)).enabled).toBe(false);
  });

  it("meminta kode lagi terlalu cepat kena jeda", async () => {
    await createPhoneVerification(USER, PHONE);
    const again = await createPhoneVerification(USER, PHONE);
    expect(again.ok).toBe(false);
  });

  it("tidak bisa mengaktifkan pengingat tanpa nomor terverifikasi", async () => {
    expect(await setReminderEnabled(USER, true)).toEqual({
      ok: false,
      reason: "PHONE_NOT_VERIFIED",
    });
  });

  it("mematikan pengingat membatalkan tindak lanjut yang belum terkirim", async () => {
    await verifyPhone();
    await scheduleFollowUp({
      userId: USER,
      topics: ["keluarga"],
      supportNeed: "solusi",
      contextNote: "Capek",
      dueAt: new Date(Date.now() - 1000),
    });
    await setReminderEnabled(USER, false);
    expect(await listDueFollowUps()).toHaveLength(0);
  });

  it("menghapus nomor mematikan pengingat", async () => {
    await verifyPhone();
    const pref = await removeReminderPhone(USER);
    expect(pref.phone).toBeNull();
    expect(pref.enabled).toBe(false);
  });
});

describe("Tindak lanjut esok hari", () => {
  beforeEach(() => resetReminderStoreForTests());

  it("tidak dijadwalkan bila pengingat belum aktif", async () => {
    const r = await scheduleFollowUp({
      userId: USER,
      topics: [],
      supportNeed: "didengar",
      contextNote: "",
    });
    expect(r).toEqual({ ok: false, reason: "NOT_ENABLED" });
  });

  it("hanya satu tindak lanjut tertunda per pengguna dan tautan hanya untuk pemiliknya", async () => {
    await verifyPhone();
    const past = new Date(Date.now() - 1000);
    await scheduleFollowUp({ userId: USER, topics: ["a"], supportNeed: "didengar", contextNote: "lama", dueAt: past });
    const second = await scheduleFollowUp({
      userId: USER,
      topics: ["keluarga"],
      supportNeed: "solusi",
      contextNote: "baru",
      dueAt: past,
    });
    if (!second.ok) throw new Error("gagal menjadwalkan");

    const due = await listDueFollowUps();
    expect(due).toHaveLength(1);
    expect(due[0].contextNote).toBe("baru");

    // Belum terkirim → tautan belum berlaku.
    expect(await resumeFollowUp(USER, second.id)).toBeNull();
    await markFollowUpSent(second.id);
    expect(await listDueFollowUps()).toHaveLength(0);

    const resumed = await resumeFollowUp(USER, second.id);
    expect(resumed?.contextNote).toBe("baru");
    expect(resumed?.openedAt).not.toBeNull();
    // Pengguna lain tidak bisa membuka.
    expect(await resumeFollowUp("usr-lain", second.id)).toBeNull();
  });

  it("dijadwalkan pukul 19.00 WIB keesokan harinya", () => {
    // 10 Nov 2026 15:00 UTC = 22:00 WIB → target 11 Nov 19:00 WIB = 12:00 UTC
    expect(nextEveningWib(new Date("2026-11-10T15:00:00Z")).toISOString()).toBe(
      "2026-11-11T12:00:00.000Z",
    );
    // 10 Nov 2026 18:00 UTC = 11 Nov 01:00 WIB → target 12 Nov 19:00 WIB
    expect(nextEveningWib(new Date("2026-11-10T18:00:00Z")).toISOString()).toBe(
      "2026-11-12T12:00:00.000Z",
    );
  });
});

describe("Isi pesan WhatsApp", () => {
  it("OTP memuat kode; pengingat tidak memuat detail cerita dan menyertakan jalur bantuan", () => {
    expect(buildOtpMessage("123456")).toContain("123456");
    const text = buildFollowUpMessage({
      name: "Raka Putra",
      supportNeed: "solusi",
      link: "https://lira.test/cerita?lanjut=abc",
    });
    expect(text).toContain("Hai Raka");
    expect(text).toContain("https://lira.test/cerita?lanjut=abc");
    expect(text).toContain("119");
  });
});

describe("Check-in sekali sehari (WIB)", () => {
  it("mengenali check-in hari yang sama menurut WIB, bukan UTC", () => {
    // 23:30 WIB 10 Nov = 16:30 UTC 10 Nov; 00:30 WIB 11 Nov = 17:30 UTC 10 Nov
    expect(wibDateKey("2026-11-10T16:30:00Z")).toBe("2026-11-10");
    expect(wibDateKey("2026-11-10T17:30:00Z")).toBe("2026-11-11");
    const now = new Date("2026-11-10T17:45:00Z"); // 11 Nov 00:45 WIB
    expect(findTodayCheckIn([{ createdAt: "2026-11-10T16:30:00Z" }], now)).toBeUndefined();
    expect(findTodayCheckIn([{ createdAt: "2026-11-10T17:30:00Z" }], now)).toBeDefined();
  });
});

describe("Sesi lanjutan dari pengingat", () => {
  beforeEach(() => useSessionStore.getState().clearAllData());

  it("membuka chat dengan konteks sebelumnya dan pilihan cepat aktif", () => {
    useSessionStore.getState().startFollowUpSession({
      topics: [],
      supportNeed: "solusi",
      contextNote: "Capek berkepanjangan.",
    });
    const s = useSessionStore.getState();
    expect(s.followUpActive).toBe(true);
    expect(s.supportNeed).toBe("solusi");
    expect(s.selectedTopics).toEqual(["lainnya"]);
    expect(s.messages).toHaveLength(1);
    expect(s.messages[0].content).toContain("Capek berkepanjangan.");
  });
});

describe("Bubble pilihan di chat", () => {
  beforeEach(() => useSessionStore.getState().clearAllData());

  it("memilih kebutuhan menambah bubble pengguna tanpa dihitung sebagai cerita", () => {
    useSessionStore.getState().announceSupportNeed("didengar");
    const s = useSessionStore.getState();
    expect(s.supportNeed).toBe("didengar");
    expect(s.choiceBubbles).toHaveLength(1);
    expect(s.choiceBubbles[0].content).toContain("didengar");
    // Bubble pilihan bukan pesan "user" sehingga kedalaman & riwayat AI tidak terpengaruh.
    expect(s.messages.filter((m) => m.role === "user")).toHaveLength(0);
    expect(s.messages.at(-1)?.role).toBe("assistant");
  });
});

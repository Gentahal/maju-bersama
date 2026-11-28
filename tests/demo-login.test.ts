import { afterEach, describe, expect, it } from "vitest";
import { authenticateConnectedUser, isDemoLoginEnabled } from "@/lib/db/connected-store";

const original = process.env.DEMO_LOGIN_ENABLED;
afterEach(() => {
  if (original === undefined) delete process.env.DEMO_LOGIN_ENABLED;
  else process.env.DEMO_LOGIN_ENABLED = original;
});

describe("Login demo juri dimatikan", () => {
  it("nonaktif secara bawaan dan hanya aktif bila diaktifkan eksplisit", () => {
    delete process.env.DEMO_LOGIN_ENABLED;
    expect(isDemoLoginEnabled()).toBe(false);
    process.env.DEMO_LOGIN_ENABLED = "false";
    expect(isDemoLoginEnabled()).toBe(false);
    process.env.DEMO_LOGIN_ENABLED = "true";
    expect(isDemoLoginEnabled()).toBe(true);
  });

  it("menolak login 1-klik per peran saat nonaktif", async () => {
    delete process.env.DEMO_LOGIN_ENABLED;
    for (const role of ["STUDENT", "COUNSELOR", "ADMIN"] as const) {
      const res = await authenticateConnectedUser({ role });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.errorCode).toBe("DEMO_DISABLED");
    }
  });
});

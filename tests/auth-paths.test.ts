import { describe, expect, it } from "vitest";
import { homePathForRole, safeNextPath } from "@/lib/auth/paths";

describe("Rute autentikasi", () => {
  it("mengarahkan tiap peran ke beranda masing-masing", () => {
    expect(homePathForRole("STUDENT")).toBe("/cerita");
    expect(homePathForRole("COUNSELOR")).toBe("/counselor");
    expect(homePathForRole("ADMIN")).toBe("/admin");
  });

  it("hanya menerima tujuan internal untuk ?next= (cegah open redirect)", () => {
    expect(safeNextPath("/cerita")).toBe("/cerita");
    expect(safeNextPath("/dasbor?tab=1")).toBe("/dasbor?tab=1");
    expect(safeNextPath("https://evil.example")).toBeNull();
    expect(safeNextPath("//evil.example")).toBeNull();
    expect(safeNextPath("/api/auth/session")).toBeNull();
    expect(safeNextPath("/\\evil.example")).toBeNull();
    expect(safeNextPath(null)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { canManageStaff, canOpen, isProtectedMode, percent } from "./admin";

describe("admin access", () => {
  it("lets the master account open every section", () => {
    for (const s of ["overview", "users", "moderation", "audit", "team"] as const)
      expect(canOpen("super_admin", s)).toBe(true);
  });
  it("keeps moderators out of finance overview and audit", () => {
    expect(canOpen("moderador", "moderation")).toBe(true);
    expect(canOpen("moderador", "overview")).toBe(false);
    expect(canOpen("moderador", "audit")).toBe(false);
  });
  it("blocks people without a staff role", () => {
    expect(canOpen(null, "users")).toBe(false);
  });
  it("only the master account manages staff", () => {
    expect(canManageStaff("super_admin")).toBe(true);
    expect(canManageStaff("admin")).toBe(false);
  });
});

describe("protected negotiation", () => {
  it("applies to freelance and services, not jobs or networking", () => {
    expect(isProtectedMode("freelancer")).toBe(true);
    expect(isProtectedMode("servicos")).toBe(true);
    expect(isProtectedMode("empregos")).toBe(false);
    expect(isProtectedMode("networking")).toBe(false);
  });
  it("reports missing data instead of a fake rate", () => {
    expect(percent(1, 0)).toBeNull();
    expect(percent(1, 4)).toBe("25%");
  });
});

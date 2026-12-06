import { describe, it, expect } from "vitest";
import {
  skillCompatibility,
  isBilateral,
  actionSchema,
  messageSchema,
  remainingSuperMatches,
  DEFAULT_SUPER_DAILY_LIMIT,
} from "./connections";
const target = "e8f17c69-504d-4d32-8b66-3b1dc4923dfc";
const opportunity = "5ea3e0d4-7f58-4d67-b9c3-260b41f1c8cb";
describe("Professional connections", () => {
  it("provides 10 free Super Matches per person per day", () => {
    expect(DEFAULT_SUPER_DAILY_LIMIT).toBe(10);
    expect(remainingSuperMatches(0)).toBe(10);
    expect(remainingSuperMatches(9)).toBe(1);
    expect(remainingSuperMatches(10)).toBe(0);
    expect(remainingSuperMatches(11)).toBe(0);
  });
  it("only creates bilateral interest when both sides express interest", () => {
    expect(isBilateral("interest", "pass")).toBe(false);
    expect(isBilateral("saved", "interest")).toBe(false);
    expect(isBilateral("interest", "interest")).toBe(true);
    expect(isBilateral("super", "interest")).toBe(true);
  });
  it("keeps networking independent from job and project opportunities", () => {
    expect(
      actionSchema.safeParse({
        targetId: target,
        mode: "networking",
        action: "interest",
        opportunityId: opportunity,
      }).success,
    ).toBe(false);
    expect(
      actionSchema.safeParse({ targetId: target, mode: "networking", action: "interest" }).success,
    ).toBe(true);
  });
  it("requires a concrete opportunity for freelancer, services and jobs", () => {
    for (const mode of ["freelancer", "servicos", "empregos"]) {
      expect(actionSchema.safeParse({ targetId: target, mode, action: "interest" }).success).toBe(
        false,
      );
      expect(
        actionSchema.safeParse({
          targetId: target,
          mode,
          action: "interest",
          opportunityId: opportunity,
        }).success,
      ).toBe(true);
    }
  });
  it("calculates skill compatibility rather than generating random percentages", () => {
    expect(skillCompatibility(["React", "Figma"], ["react"]).percent).toBe(50);
    expect(skillCompatibility(["React", "React"], ["React"]).percent).toBe(100);
  });
  it("does not invent compatibility when skills are missing", () => {
    expect(skillCompatibility([], ["React"]).percent).toBeNull();
    expect(skillCompatibility(["React"], []).percent).toBeNull();
  });
  it("rejects empty and oversized messages", () => {
    expect(
      messageSchema.safeParse({ matchId: opportunity, clientKey: target, content: "   " }).success,
    ).toBe(false);
    expect(
      messageSchema.safeParse({
        matchId: opportunity,
        clientKey: target,
        content: "a".repeat(4001),
      }).success,
    ).toBe(false);
    expect(
      messageSchema.safeParse({
        matchId: opportunity,
        clientKey: target,
        content: "Olá, vamos conversar sobre o escopo?",
      }).success,
    ).toBe(true);
  });
});

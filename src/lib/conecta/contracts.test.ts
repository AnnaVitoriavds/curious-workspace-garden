import { describe, expect, it } from "vitest";
import { needsMyAcceptance } from "./contracts";

const base = { status: "pending", hirer_id: "h", provider_id: "p", hirer_accepted_at: null, provider_accepted_at: null };

describe("contract acceptance", () => {
  it("asks each party to accept a pending contract", () => {
    expect(needsMyAcceptance(base, "h")).toBe(true);
    expect(needsMyAcceptance(base, "p")).toBe(true);
  });
  it("stops asking someone who already accepted", () => {
    expect(needsMyAcceptance({ ...base, hirer_accepted_at: "2026-12-08" }, "h")).toBe(false);
  });
  it("never asks on active or cancelled contracts", () => {
    expect(needsMyAcceptance({ ...base, status: "active" }, "p")).toBe(false);
    expect(needsMyAcceptance({ ...base, status: "cancelled" }, "h")).toBe(false);
  });
});

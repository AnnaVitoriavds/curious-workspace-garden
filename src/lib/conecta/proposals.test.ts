import { describe, expect, it } from "vitest";
import { proposalBreakdown, proposalSchema } from "./proposals";

describe("proposal breakdown", () => {
  it("provider receives the full amount and the hirer pays the bracket fee on top", () => {
    expect(proposalBreakdown(1500)).toEqual({
      providerReceives: 1500,
      feeRate: 10,
      hirerFee: 150,
      hirerTotal: 1650,
    });
  });
  it("uses 30% above R$ 10.000", () => {
    expect(proposalBreakdown(12000).hirerFee).toBe(3600);
  });
});

describe("proposal validation", () => {
  const ok = { amount: 800, days: 10, scope: "Criação de site institucional", deliverables: "Site", message: "" };
  it("accepts a complete proposal", () => {
    expect(proposalSchema.safeParse(ok).success).toBe(true);
  });
  it("rejects zero value and zero days", () => {
    expect(proposalSchema.safeParse({ ...ok, amount: 0 }).success).toBe(false);
    expect(proposalSchema.safeParse({ ...ok, days: 0 }).success).toBe(false);
  });
});

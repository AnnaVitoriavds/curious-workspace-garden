import { describe, expect, it } from "vitest";
import { calculatePrice, hirerFee, hirerFeeRate, initialPricing, pricingSchema } from "./pricing";
describe("Sustainable pricing", () => {
  it("covers labor and operational costs in the minimum price", () => {
    const r = calculatePrice({
      ...initialPricing,
      hours: 10,
      rate: 100,
      costs: 200,
      tax: 0,
      margin: 20,
      commission: 0,
    });
    expect(r.minimum).toBe(1200);
    expect(r.total).toBe(1500);
    expect(r.profit).toBe(300);
  });
  it("distinguishes profit margin from markup", () => {
    const r = calculatePrice({
      ...initialPricing,
      hours: 10,
      rate: 100,
      costs: 0,
      tax: 0,
      commission: 0,
      margin: 20,
    });
    expect(r.actualMargin).toBe(20);
    expect(r.markup).toBe(25);
  });
  it("warns when discount fails to cover costs", () => {
    const r = calculatePrice({
      ...initialPricing,
      hours: 10,
      rate: 100,
      costs: 0,
      tax: 0,
      commission: 0,
      margin: 20,
      discount: 30,
    });
    expect(r.total).toBe(875);
    expect(r.belowMinimum).toBe(true);
  });
  it("accounts for taxes and platform commission without inventing official rates", () => {
    const r = calculatePrice({
      ...initialPricing,
      hours: 10,
      rate: 100,
      costs: 0,
      tax: 10,
      commission: 10,
      margin: 0,
    });
    expect(r.minimum).toBe(1250);
    expect(r.deductions).toBe(250);
    expect(r.profit).toBe(0);
  });
  it("rejects an impossible sum of percentages", () => {
    expect(
      pricingSchema.safeParse({ ...initialPricing, margin: 60, tax: 20, commission: 20 }).success,
    ).toBe(false);
  });
  it("splits the discounted final total into installments", () => {
    const r = calculatePrice({
      ...initialPricing,
      hours: 10,
      rate: 100,
      costs: 0,
      tax: 0,
      commission: 0,
      margin: 20,
      discount: 0,
      installments: 5,
    });
    expect(r.installment).toBe(250);
  });
});
describe("Hirer fee brackets", () => {
  it("charges 5% up to R$ 500", () => expect(hirerFeeRate(500)).toBe(5));
  it("charges 10% up to R$ 2.000", () => expect(hirerFeeRate(2000)).toBe(10));
  it("charges 20% up to R$ 10.000", () => expect(hirerFeeRate(10000)).toBe(20));
  it("charges 30% above R$ 10.000", () => expect(hirerFeeRate(10000.01)).toBe(30));
  it("adds the fee on top for the hirer", () => expect(hirerFee(1000)).toEqual({ rate: 10, fee: 100, hirerTotal: 1100 }));
});

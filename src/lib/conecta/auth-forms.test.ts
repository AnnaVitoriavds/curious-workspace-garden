import { describe, expect, it } from "vitest";
import { authErrorMessage, hirerSignup, passwordRule, providerSignup } from "./auth-forms";

const common = {
  name: "Ana Souza",
  email: "ana@exemplo.com",
  phone: "(11) 99999-0000",
  city: "São Paulo",
  state: "sp",
  password: "senha1234",
  confirm: "senha1234",
  terms: true as const,
};

describe("sign-up rules", () => {
  it("accepts a complete provider sign-up", () => {
    expect(
      providerSignup.safeParse({ ...common, area: "Design", skills: "Logo", experience: "iniciante" })
        .success,
    ).toBe(true);
  });
  it("rejects passwords that do not match", () => {
    const r = providerSignup.safeParse({
      ...common,
      confirm: "outra1234",
      area: "Design",
      skills: "Logo",
      experience: "iniciante",
    });
    expect(r.success).toBe(false);
  });
  it("requires accepting the terms", () => {
    expect(
      providerSignup.safeParse({ ...common, terms: false, area: "D", skills: "L", experience: "iniciante" })
        .success,
    ).toBe(false);
  });
  it("requires a company name only for companies", () => {
    expect(hirerSignup.safeParse({ ...common, hirerType: "pf", company: "" }).success).toBe(true);
    expect(hirerSignup.safeParse({ ...common, hirerType: "pj", company: "" }).success).toBe(false);
  });
  it("requires at least 8 characters with letters and numbers", () => {
    expect(passwordRule.safeParse("abc12").success).toBe(false);
    expect(passwordRule.safeParse("abcdefgh").success).toBe(false);
    expect(passwordRule.safeParse("abcdefg1").success).toBe(true);
  });
  it("explains duplicate accounts in Portuguese", () => {
    expect(authErrorMessage({ code: "user_already_exists" })).toContain("Já existe uma conta");
  });
});

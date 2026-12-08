import { describe, expect, it } from "vitest";
import { serviceIntent } from "./service-intent";

describe("service onboarding intent", () => {
  it("accepts the service provider choice", () => {
    expect(serviceIntent("provide")).toBe("provide");
  });
  it("accepts the hiring choice", () => {
    expect(serviceIntent("hire")).toBe("hire");
  });
  it("does not treat an authorization role as a service intent", () => {
    expect(serviceIntent("admin")).toBeNull();
    expect(serviceIntent(undefined)).toBeNull();
  });
});

import { loginDestination, signupDestination } from "./service-intent";
describe("job seekers and destinations", () => {
  it("accepts the job seeker choice", () => {
    expect(serviceIntent("job")).toBe("job");
  });
  it("sends each profile to its own area after login", () => {
    expect(loginDestination("provide")).toEqual({ to: "/" });
    expect(loginDestination("hire")).toEqual({ to: "/propostas" });
    expect(loginDestination("job")).toEqual({ to: "/oportunidades", search: { categoria: "empregos" } });
  });
  it("sends new providers to complete their professional profile", () => {
    expect(signupDestination("provide")).toEqual({ to: "/perfil" });
    expect(signupDestination("hire")).toEqual({ to: "/propostas" });
  });
});

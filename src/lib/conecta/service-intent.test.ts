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

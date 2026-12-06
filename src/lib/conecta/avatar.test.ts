import { describe, expect, it } from "vitest";
import { avatarError, avatarPathFor, intentLabel } from "./avatar";

describe("profile photo rules", () => {
  it("accepts a JPG under 3 MB", () => {
    expect(avatarError({ type: "image/jpeg", size: 500_000 })).toBeNull();
  });
  it("rejects files over 3 MB", () => {
    expect(avatarError({ type: "image/png", size: 3 * 1024 * 1024 + 1 })).not.toBeNull();
  });
  it("rejects non-image files", () => {
    expect(avatarError({ type: "application/pdf", size: 1000 })).not.toBeNull();
  });
  it("stores each photo inside the owner's own folder", () => {
    expect(avatarPathFor("u1", "image/webp", 5)).toBe("u1/avatar-5.webp");
  });
  it("labels providers and hirers in conversations", () => {
    expect(intentLabel("provide")).toBe("Prestador de serviço");
    expect(intentLabel("hire")).toBe("Contratante");
    expect(intentLabel(null)).toBeNull();
  });
});

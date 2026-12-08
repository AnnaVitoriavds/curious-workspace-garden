import { describe, expect, it } from "vitest";
import { bottomTabs, isActive, navGroups, profileProgress } from "./navigation";

describe("navigation", () => {
  it("phone bar has exactly Início, Explorar, Match, Mensagens, Perfil", () => {
    expect(bottomTabs.map((t) => t.label)).toEqual(["Início", "Explorar", "Match", "Mensagens", "Perfil"]);
  });
  it("only hirers get the publish shortcut in the menu", () => {
    const has = (i: Parameters<typeof navGroups>[0]) =>
      navGroups(i).some((g) => g.items.some((n) => n.to === "/publicar-projeto"));
    expect(has("hire")).toBe(true);
    expect(has("provide")).toBe(false);
    expect(has("job")).toBe(false);
  });
  it("home matches only the root path", () => {
    expect(isActive("/match", "/")).toBe(false);
    expect(isActive("/", "/")).toBe(true);
  });
});

describe("profileProgress", () => {
  it("is 0% for an empty profile and 100% when every item is filled", () => {
    expect(profileProgress({}).percent).toBe(0);
    expect(
      profileProgress({
        name: "Ana Lima",
        title: "Designer",
        bio: "Designer de produto com oito anos de experiência em apps.",
        location: "Brasília",
        skills: ["Figma", "UX", "UI"],
        avatar_path: "a/b.png",
        portfolio: 1,
      }).percent,
    ).toBe(100);
  });
  it("lists what is missing", () => {
    const r = profileProgress({ name: "Ana", skills: ["Figma"] });
    expect(r.missing.map((m) => m.label)).toContain("Ao menos 3 habilidades");
    expect(r.percent).toBe(14);
  });
});

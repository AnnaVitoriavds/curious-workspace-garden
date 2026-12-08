import { describe, it, expect } from "vitest";
import { inCity, regionLabels } from "./regions";

describe("regions", () => {
  it("covers DF and the Entorno cities the owner named", () => {
    for (const c of ["Valparaíso de Goiás - GO", "Santa Maria - DF", "Gama - DF", "Cidade Ocidental - GO", "Luziânia - GO"])
      expect(regionLabels).toContain(c);
  });
  it("matches the same city regardless of accents", () => {
    expect(inCity("Luziania - GO", "Luziânia - GO")).toBe(true);
    expect(inCity("Gama - DF", "Santa Maria - DF")).toBe(false);
  });
  it("remote work matches every city and no filter matches all", () => {
    expect(inCity("Remoto", "Gama - DF")).toBe(true);
    expect(inCity("Taguatinga - DF", "")).toBe(true);
  });
});

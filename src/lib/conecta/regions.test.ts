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

import { distanceToLocation, nearestCity } from "./regions";
import { jobFeeRate } from "./pricing";
describe("geolocation and job fee", () => {
  it("finds the nearest city and distances", () => {
    expect(nearestCity([-15.833, -48.056])?.name).toBe("Taguatinga");
    expect(distanceToLocation([-15.833, -48.056], "Remoto")).toBeNull();
    expect(distanceToLocation([-15.833, -48.056], "Gama - DF")!).toBeGreaterThan(15);
  });
  it("job fee brackets on first salary", () => {
    expect(jobFeeRate(2000)).toBe(20);
    expect(jobFeeRate(2000.01)).toBe(30);
    expect(jobFeeRate(5000)).toBe(30);
    expect(jobFeeRate(5001)).toBe(40);
  });
});

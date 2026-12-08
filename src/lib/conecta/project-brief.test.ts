import { describe, expect, it } from "vitest";
import { emptyDraft, stepErrors, toOpportunityRow, type ProjectDraft } from "./project-brief";

const complete: ProjectDraft = {
  ...emptyDraft("freelancer"),
  title: "Site institucional",
  service_category: "tecnologia",
  area: "Desenvolvimento web",
  objective: "Ter presença online profissional",
  description: "Preciso de um site com cinco páginas, formulário de orçamento e blog simples.",
  problem: "Clientes não encontram a empresa na internet",
  expected_result: "Site publicado e fácil de atualizar",
  skills: "React, SEO",
  deliverables: "Site publicado com cinco páginas",
  acceptance_criteria: "Todas as páginas funcionando no celular",
  budget_mode: "range",
  budget_min: 2000,
  budget_max: 4000,
};

describe("detailed project publishing", () => {
  it("does not accept a project with only a title and a generic description", () => {
    const errors = stepErrors(0, { ...emptyDraft(), title: "Preciso de um app", description: "Um app" });
    expect(errors["objective"]).toBeDefined();
    expect(errors["problem"]).toBeDefined();
    expect(errors["description"]).toBeDefined();
  });
  it("requires deliverables and approval criteria", () => {
    const errors = stepErrors(1, { ...complete, deliverables: "", acceptance_criteria: "" });
    expect(Object.keys(errors).sort()).toEqual(["acceptance_criteria", "deliverables"]);
  });
  it("requires a minimum and maximum for a budget range, in order", () => {
    expect(stepErrors(2, { ...complete, budget_min: null })["budget_min"]).toBeDefined();
    expect(stepErrors(2, { ...complete, budget_min: 5000, budget_max: 1000 })["budget_max"]).toBeDefined();
  });
  it("allows publishing open to proposals without a value", () => {
    expect(stepErrors(2, { ...complete, budget_mode: "open", budget_min: null, budget_max: null })).toEqual({});
  });
  it("requires a city for on-site work", () => {
    expect(stepErrors(3, { ...complete, work_mode: "presencial", location: "Remoto" })["location"]).toBeDefined();
  });
  it("stores the range and the brief fields in the published row", () => {
    const row = toOpportunityRow(complete);
    expect(row.budget_min).toBe(2000);
    expect(row.budget_max).toBe(4000);
    expect(row.details.deliverables).toBe("Site publicado com cinco páginas");
    expect(row.skills).toEqual(["React", "SEO"]);
  });
});

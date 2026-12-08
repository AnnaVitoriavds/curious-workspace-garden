import { z } from "zod";
import { serviceCategories, type ServiceCategory } from "./proposals";

/** Structured brief for freelance and service projects (stored in opportunities.details). */
export const budgetModes = [
  { key: "fixed", label: "Já possuo um orçamento definido" },
  { key: "range", label: "Possuo uma faixa de orçamento" },
  { key: "ai_help", label: "Preciso de ajuda da inteligência artificial" },
  { key: "open", label: "Estou aberto a receber propostas" },
] as const;
export type BudgetMode = (typeof budgetModes)[number]["key"];

export const urgencyLevels = [
  { key: "baixa", label: "Sem pressa" },
  { key: "media", label: "Normal" },
  { key: "alta", label: "Urgente" },
] as const;
export const projectWorkModes = [
  { key: "remoto", label: "Remoto" },
  { key: "presencial", label: "Presencial" },
  { key: "hibrido", label: "Híbrido" },
] as const;

const text = (min: number, max: number, msg: string) => z.string().trim().min(min, msg).max(max);
const optional = (max: number) => z.string().trim().max(max);
const categoryKeys = serviceCategories.map((c) => c.key) as [ServiceCategory, ...ServiceCategory[]];

export const attachmentSchema = z.object({
  path: z.string().min(3).max(400),
  name: z.string().min(1).max(200),
  type: z.string().max(120),
  size: z.number().int().min(0),
});
export type ProjectAttachment = z.infer<typeof attachmentSchema>;

export const aboutStep = z.object({
  title: text(5, 160, "Dê um nome ao projeto (mínimo 5 caracteres)."),
  category: z.enum(["freelancer", "servicos"]),
  service_category: z.enum(categoryKeys, { message: "Escolha a categoria." }),
  subcategory: optional(120),
  area: text(2, 160, "Informe a área profissional."),
  objective: text(10, 600, "Descreva o objetivo principal (mínimo 10 caracteres)."),
  description: text(40, 4000, "Detalhe o projeto com pelo menos 40 caracteres."),
  problem: text(10, 1500, "Explique o problema que deseja resolver."),
  expected_result: text(10, 1500, "Descreva o resultado esperado."),
});
export const requirementsStep = z.object({
  skills: text(2, 2000, "Informe ao menos uma habilidade necessária."),
  experience: optional(300),
  tools: optional(1000),
  responsibilities: optional(2000),
  materials: optional(1500),
  references: optional(1500),
  deliverables: text(10, 3000, "Liste os entregáveis obrigatórios."),
  acceptance_criteria: text(10, 3000, "Defina os critérios de aprovação da entrega."),
});
export const budgetStep = z
  .object({
    budget_mode: z.enum(["fixed", "range", "ai_help", "open"], {
      message: "Escolha como deseja tratar o orçamento.",
    }),
    budget: z.number().min(0).max(10000000),
    budget_min: z.number().min(0).max(10000000).nullable(),
    budget_max: z.number().min(0).max(10000000).nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.budget_mode === "fixed" && v.budget <= 0)
      ctx.addIssue({ code: "custom", path: ["budget"], message: "Informe o valor do orçamento." });
    if (v.budget_mode === "range") {
      if (v.budget_min == null || v.budget_max == null || v.budget_max <= 0)
        ctx.addIssue({ code: "custom", path: ["budget_min"], message: "Informe o valor mínimo e o máximo." });
      else if (v.budget_min > v.budget_max)
        ctx.addIssue({ code: "custom", path: ["budget_max"], message: "O máximo precisa ser maior que o mínimo." });
    }
  });
export const scheduleStep = z
  .object({
    start_date: optional(10),
    deadline_date: optional(10),
    urgency: z.enum(["baixa", "media", "alta"]),
    work_mode: z.enum(["remoto", "presencial", "hibrido"]),
    location: text(2, 120, "Informe a localização."),
    staged_delivery: z.boolean(),
    meetings: optional(300),
  })
  .superRefine((v, ctx) => {
    if (v.work_mode !== "remoto" && v.location === "Remoto")
      ctx.addIssue({ code: "custom", path: ["location"], message: "Escolha a cidade do serviço presencial ou híbrido." });
    if (v.start_date && v.deadline_date && v.deadline_date < v.start_date)
      ctx.addIssue({ code: "custom", path: ["deadline_date"], message: "O prazo de conclusão precisa ser depois do início." });
  });

export type ProjectDraft = z.input<typeof aboutStep> &
  z.input<typeof requirementsStep> &
  z.input<typeof budgetStep> &
  z.input<typeof scheduleStep> & { attachments: ProjectAttachment[] };

export const emptyDraft = (category: "freelancer" | "servicos" = "freelancer"): ProjectDraft => ({
  title: "",
  category,
  service_category: "" as ServiceCategory,
  subcategory: "",
  area: "",
  objective: "",
  description: "",
  problem: "",
  expected_result: "",
  skills: "",
  experience: "",
  tools: "",
  responsibilities: "",
  materials: "",
  references: "",
  deliverables: "",
  acceptance_criteria: "",
  budget_mode: "" as BudgetMode,
  budget: 0,
  budget_min: null,
  budget_max: null,
  start_date: "",
  deadline_date: "",
  urgency: "media",
  work_mode: "remoto",
  location: "Remoto",
  staged_delivery: false,
  meetings: "",
  attachments: [],
});

export const projectSteps = [
  { key: "about", label: "Sobre o projeto", schema: aboutStep },
  { key: "requirements", label: "Requisitos", schema: requirementsStep },
  { key: "budget", label: "Orçamento", schema: budgetStep },
  { key: "schedule", label: "Prazo e localização", schema: scheduleStep },
  { key: "files", label: "Arquivos e referências", schema: null },
  { key: "review", label: "Revisão inteligente", schema: null },
] as const;

/** Field errors for one step (empty object when the step is complete). */
export function stepErrors(step: number, draft: ProjectDraft): Record<string, string> {
  const schema = projectSteps[step]?.schema;
  if (!schema) return {};
  const r = schema.safeParse(draft);
  if (r.success) return {};
  const out: Record<string, string> = {};
  for (const issue of r.error.issues) {
    const k = String(issue.path[0] ?? "form");
    out[k] ??= issue.message;
  }
  return out;
}

export const splitList = (v: string) =>
  v
    .split(",")
    .map((s) => s.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 30);

/** Builds the row to insert; throws when any step is incomplete. */
export function toOpportunityRow(draft: ProjectDraft) {
  const a = aboutStep.parse(draft);
  const r = requirementsStep.parse(draft);
  const b = budgetStep.parse(draft);
  const s = scheduleStep.parse(draft);
  const attachments = z.array(attachmentSchema).max(10).parse(draft.attachments);
  return {
    title: a.title,
    description: a.description,
    category: a.category,
    service_category: a.service_category,
    location: s.work_mode === "remoto" ? "Remoto" : s.location,
    skills: splitList(r.skills),
    budget_mode: b.budget_mode,
    budget: b.budget_mode === "fixed" ? b.budget : b.budget_mode === "range" ? (b.budget_max ?? 0) : 0,
    budget_min: b.budget_mode === "range" ? b.budget_min : null,
    budget_max: b.budget_mode === "range" ? b.budget_max : null,
    details: {
      subcategory: a.subcategory,
      area: a.area,
      objective: a.objective,
      problem: a.problem,
      expected_result: a.expected_result,
      experience: r.experience,
      tools: r.tools,
      responsibilities: r.responsibilities,
      materials: r.materials,
      references: r.references,
      deliverables: r.deliverables,
      acceptance_criteria: r.acceptance_criteria,
      start_date: s.start_date,
      deadline_date: s.deadline_date,
      urgency: s.urgency,
      work_mode: s.work_mode,
      staged_delivery: s.staged_delivery ? "sim" : "nao",
      meetings: s.meetings,
      attachments,
    },
  };
}

/** Labels for the public project view; only filled fields are shown. */
export const detailLabels: { key: string; label: string }[] = [
  { key: "area", label: "Área profissional" },
  { key: "subcategory", label: "Subcategoria" },
  { key: "objective", label: "Objetivo principal" },
  { key: "problem", label: "Problema a resolver" },
  { key: "expected_result", label: "Resultado esperado" },
  { key: "experience", label: "Experiência desejada" },
  { key: "tools", label: "Tecnologias e ferramentas" },
  { key: "responsibilities", label: "Responsabilidades do profissional" },
  { key: "materials", label: "Materiais necessários" },
  { key: "references", label: "Referências" },
  { key: "deliverables", label: "Entregáveis obrigatórios" },
  { key: "acceptance_criteria", label: "Critérios de aprovação" },
  { key: "meetings", label: "Disponibilidade para reuniões" },
];

export function budgetLabel(o: {
  budget: number;
  budget_mode?: string | null;
  budget_min?: number | null;
  budget_max?: number | null;
}, money: (v: number) => string) {
  if (o.budget_mode === "range" && o.budget_min != null && o.budget_max != null)
    return `${money(o.budget_min)} a ${money(o.budget_max)}`;
  if (o.budget_mode === "open" || o.budget_mode === "ai_help") return "Aberto a propostas";
  return o.budget ? money(o.budget) : "A combinar";
}

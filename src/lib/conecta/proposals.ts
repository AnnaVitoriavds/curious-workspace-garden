import { z } from "zod";
import { hirerFee, type FeeBracket } from "./pricing";

export const serviceCategories = [
  { key: "tecnologia", label: "Tecnologia e programação" },
  { key: "design", label: "Design e identidade visual" },
  { key: "marketing", label: "Marketing digital" },
  { key: "audiovisual", label: "Audiovisual" },
  { key: "fotografia", label: "Fotografia" },
  { key: "engenharia", label: "Engenharia e arquitetura" },
  { key: "educacao", label: "Educação" },
  { key: "administrativo", label: "Serviços administrativos" },
  { key: "traducao", label: "Tradução" },
  { key: "consultoria", label: "Consultoria" },
  { key: "beleza", label: "Beleza e estética" },
  { key: "residenciais", label: "Serviços residenciais" },
  { key: "assistencia", label: "Assistência técnica" },
  { key: "automotivos", label: "Serviços automotivos" },
  { key: "eventos", label: "Eventos" },
  { key: "redacao", label: "Redação" },
  { key: "redes_sociais", label: "Gestão de redes sociais" },
  { key: "outros", label: "Outras categorias" },
] as const;
export type ServiceCategory = (typeof serviceCategories)[number]["key"];
export const serviceCategoryLabel = (key: string | null | undefined) =>
  serviceCategories.find((c) => c.key === key)?.label ?? null;

export const proposalSchema = z.object({
  amount: z.number().positive().max(10000000),
  days: z.number().int().min(1).max(730),
  scope: z.string().trim().min(10).max(4000),
  deliverables: z.string().trim().min(3).max(2000),
  message: z.string().trim().max(2000),
});
export type ProposalInput = z.infer<typeof proposalSchema>;

export type ProposalStatus = "sent" | "accepted" | "declined" | "withdrawn";
export const proposalStatusLabel: Record<ProposalStatus, string> = {
  sent: "Enviada",
  accepted: "Aceita",
  declined: "Recusada",
  withdrawn: "Retirada",
};

/** What each side sees for a proposal: the provider always receives the full agreed amount. */
export function proposalBreakdown(amount: number, brackets?: FeeBracket[]) {
  const { rate, fee, hirerTotal } = hirerFee(amount, brackets);
  return { providerReceives: amount, feeRate: rate, hirerFee: fee, hirerTotal };
}

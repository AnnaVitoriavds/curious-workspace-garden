import { z } from "zod";
export const modeSchema = z.enum(["freelancer", "servicos", "empregos", "networking"]);
export type ConnectionMode = z.infer<typeof modeSchema>;
export const DEFAULT_SUPER_DAILY_LIMIT = 10;
export function remainingSuperMatches(used: number, limit = DEFAULT_SUPER_DAILY_LIMIT) {
  return Math.max(0, limit - used);
}
export const actionSchema = z
  .object({
    targetId: z.string().uuid(),
    mode: modeSchema,
    action: z.enum(["interest", "super", "pass", "saved"]),
    opportunityId: z.string().uuid().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.mode === "networking" && v.opportunityId)
      ctx.addIssue({ code: "custom", message: "Networking não utiliza oportunidade." });
    if (v.mode !== "networking" && !v.opportunityId)
      ctx.addIssue({ code: "custom", message: "Escolha a oportunidade da conexão." });
  });
export const messageSchema = z.object({
  matchId: z.string().uuid(),
  content: z.string().trim().min(1).max(4000),
  clientKey: z.string().uuid(),
});
export const modeLabel: Record<ConnectionMode, string> = {
  freelancer: "Freelancer",
  servicos: "Serviços",
  empregos: "Empregos",
  networking: "Networking",
};
export function skillCompatibility(required: string[], offered: string[]) {
  const normalize = (v: string) => v.trim().normalize("NFKC").toLocaleLowerCase("pt-BR");
  const wanted = [...new Set(required.map(normalize).filter(Boolean))];
  const skills = new Set(offered.map(normalize).filter(Boolean));
  if (!wanted.length || !skills.size)
    return {
      percent: null,
      matched: [] as string[],
      missing: wanted,
      limitation: "Faltam competências para comparar. Não há compatibilidade calculada.",
    };
  const matched = wanted.filter((s) => skills.has(s));
  const missing = wanted.filter((s) => !skills.has(s));
  return {
    percent: Math.round((matched.length / wanted.length) * 100),
    matched,
    missing,
    limitation:
      "Comparação apenas de competências declaradas. Experiência, orçamento, prazo e preferências não entram neste percentual; não é uma avaliação técnica completa.",
  };
}
export function isBilateral(left: string, right: string) {
  return ["interest", "super"].includes(left) && ["interest", "super"].includes(right);
}

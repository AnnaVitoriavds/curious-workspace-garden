import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { runStructured } from "./ai.server";
import { serviceCategories } from "./proposals";

const categoryKeys = serviceCategories.map((c) => c.key);
const briefFields = [
  "title", "area", "objective", "description", "problem", "expected_result",
  "skills", "tools", "responsibilities", "materials", "deliverables", "acceptance_criteria", "deadline",
] as const;

const briefShape = Object.fromEntries(briefFields.map((k) => [k, z.string().max(4000)])) as Record<
  (typeof briefFields)[number],
  z.ZodString
>;
const briefOutput = z.object({
  ready: z.boolean(),
  questions: z.array(z.string().max(400)).max(5),
  message: z.string().max(2000),
  service_category: z.string(),
  brief: z.object(briefShape),
});
export type BriefingResult = z.infer<typeof briefOutput>;

const briefSchema = {
  type: "object",
  additionalProperties: false,
  required: ["ready", "questions", "message", "service_category", "brief"],
  properties: {
    ready: { type: "boolean" },
    questions: { type: "array", items: { type: "string" } },
    message: { type: "string" },
    service_category: { type: "string", enum: categoryKeys },
    brief: {
      type: "object",
      additionalProperties: false,
      required: [...briefFields],
      properties: Object.fromEntries(briefFields.map((k) => [k, { type: "string" }])),
    },
  },
};

export const briefingTurn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      messages: z
        .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(4000) }))
        .min(1)
        .max(24),
    }),
  )
  .handler(async ({ data, context }) =>
    runStructured(context, {
      tool: "Briefing",
      name: "conecta_briefing",
      schema: briefSchema,
      parse: (v) => briefOutput.parse(v),
      input: data.messages,
      instructions: `Você é o Conecta Briefing IA, da plataforma brasileira CONECTA IA (DF e Entorno). Ajuda pessoas e empresas que querem contratar um freelancer ou prestador de serviços, mas não sabem explicar tecnicamente o serviço. Vale para qualquer área: tecnologia, construção, manutenção, estética, marketing, design, fotografia, educação, serviços presenciais e outras.
Conduza a conversa em português, com linguagem simples. A cada turno faça de 2 a 4 perguntas específicas e curtas sobre o que ainda falta (problema a resolver, quem vai usar, funcionalidades ou tarefas, local ou modalidade, materiais, prazo, orçamento existente, critérios para considerar o trabalho bem feito). Não repita perguntas já respondidas.
Quando tiver informação suficiente (normalmente depois de 2 ou 3 rodadas) ou quando a pessoa pedir, marque ready=true, questions vazio, e preencha o briefing profissional completo. Antes disso, ready=false e preencha o briefing parcial com o que já sabe (campos desconhecidos como string vazia).
Regras: não invente fatos que a pessoa não disse; quando sugerir algo (como um entregável comum), deixe claro em message que é sugestão para revisar. Não estime preços de mercado nem cite estatísticas. Nunca inclua telefone, e-mail, redes sociais, PIX ou links. skills é uma lista separada por vírgulas. deadline descreve o prazo informado ou fica vazio. message é uma frase curta para a pessoa. service_category deve ser a categoria mais próxima.`,
    }),
  );

const reviewOutput = z.object({
  detail_level: z.enum(["suficiente", "insuficiente"]),
  summary: z.string().max(1500),
  missing_requirements: z.array(z.string().max(400)).max(12),
  deadline_assessment: z.string().max(800),
  budget_assessment: z.string().max(800),
  recommended_skills: z.array(z.string().max(120)).max(15),
  risks: z.array(z.string().max(400)).max(12),
  deliverables_to_formalize: z.array(z.string().max(400)).max(12),
  suggestions: z.array(z.string().max(500)).max(12),
});
export type ProjectReview = z.infer<typeof reviewOutput>;
const strArr = { type: "array", items: { type: "string" } };

export const reviewProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ project: z.string().trim().min(40).max(30000) }))
  .handler(async ({ data, context }) =>
    runStructured(context, {
      tool: "Project",
      name: "conecta_project_review",
      parse: (v) => reviewOutput.parse(v),
      schema: {
        type: "object",
        additionalProperties: false,
        required: [
          "detail_level", "summary", "missing_requirements", "deadline_assessment", "budget_assessment",
          "recommended_skills", "risks", "deliverables_to_formalize", "suggestions",
        ],
        properties: {
          detail_level: { type: "string", enum: ["suficiente", "insuficiente"] },
          summary: { type: "string" },
          missing_requirements: strArr,
          deadline_assessment: { type: "string" },
          budget_assessment: { type: "string" },
          recommended_skills: strArr,
          risks: strArr,
          deliverables_to_formalize: strArr,
          suggestions: strArr,
        },
      },
      input: [{ role: "user", content: data.project }],
      instructions: `Você é a revisão inteligente de projetos da CONECTA IA. Analise o projeto de contratação de freelancer ou serviço a seguir, escrito por quem contrata, e responda em português simples:
- detail_level: se a descrição está suficientemente detalhada para um profissional orçar.
- missing_requirements: requisitos ou informações ausentes.
- deadline_assessment: se o prazo parece compatível com o escopo, explicando o raciocínio; se não houver prazo, diga isso.
- budget_assessment: se o orçamento informado parece coerente com o escopo descrito. Não cite preços de mercado, médias ou estatísticas; explique apenas fatores que aumentam ou reduzem o esforço e deixe claro que é uma opinião, não um cálculo. Se não houver valor, diga como a pessoa pode decidir.
- recommended_skills, risks (pontos a esclarecer), deliverables_to_formalize, suggestions (melhorias de texto concretas).
Você só sugere; quem contrata aprova a versão final. Não invente informações sobre a pessoa ou o negócio. Nunca inclua contatos, PIX ou links.`,
    }),
  );

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
const inputSchema = z.object({
  tool: z.enum([
    "Assistente",
    "Price",
    "Briefing",
    "Proposta",
    "Negocia",
    "Analisa",
    "Carreira",
    "Project",
  ]),
  message: z.string().trim().min(3).max(6000),
  conversationId: z.string().uuid().optional(),
  saveHistory: z.boolean(),
});
const outputSchema = z.object({
  answer: z.string().min(1).max(25000),
  nextTool: z.string(),
  limitations: z.array(z.string()),
});
export const askConecta = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(inputSchema)
  .handler(async ({ data, context }) => {
    const { data: usageId, error: limitError } = await context.supabase.rpc("reserve_ai_request", {
      _tool: data.tool,
    });
    if (limitError || !usageId)
      throw new Error(
        limitError?.message.includes("20")
          ? "Você atingiu o limite diário de 20 solicitações."
          : "Não foi possível iniciar a consulta.",
      );
    let conversationId = data.conversationId;
    let history: { role: "user" | "assistant"; content: string }[] = [];
    if (conversationId) {
      const { data: owned } = await context.supabase
        .from("ai_conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("user_id", context.userId)
        .maybeSingle();
      if (!owned) throw new Error("Conversa não encontrada.");
      const { data: rows } = await context.supabase
        .from("ai_messages")
        .select("role,content")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: false })
        .limit(8);
      history = (rows ?? [])
        .reverse()
        .map((r) => ({ role: r.role === "assistant" ? "assistant" : "user", content: r.content }));
    }
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        reasoning: { effort: "low" },
        max_output_tokens: 4000,
        instructions: `Você é a CONECTA IA, assistente profissional brasileiro. Ferramenta atual: ${data.tool}. Responda em português, de forma útil e específica. Não invente dados de mercado, vagas, pessoas, avaliações ou contratações. Indique limitações e peça informações ausentes. Não use características protegidas para recomendar candidatos. Não envie mensagens, aceite contratos ou contrate automaticamente. Para Price, explique custos, margem versus markup, impostos e escopo, e forneça estimativas claramente identificadas. Os cálculos finais pertencem à calculadora determinística. Para Briefing, levante objetivo, público, funcionalidades, orçamento e prazo. Para Proposta, produza um rascunho revisável, nunca um contrato aceito. Para Carreira, adapte ao objetivo informado. Não revele informações de outros usuários. Retorne o objeto estruturado solicitado. nextTool deve ser um nome de ferramenta pertinente ou Assistente.`,
        input: [...history, { role: "user", content: data.message }],
        text: {
          format: {
            type: "json_schema",
            name: "conecta_answer",
            strict: true,
            schema: {
              type: "object",
              properties: {
                answer: { type: "string" },
                nextTool: { type: "string" },
                limitations: { type: "array", items: { type: "string" } },
              },
              required: ["answer", "nextTool", "limitations"],
              additionalProperties: false,
            },
          },
        },
      });
      let text = "";
      let inputTokens = 0;
      let outputTokens = 0;
      let completed = false;
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") text += event.delta;
        if (event.type === "response.completed") {
          completed = true;
          inputTokens = event.response.usage?.input_tokens ?? 0;
          outputTokens = event.response.usage?.output_tokens ?? 0;
        }
      }
      if (!completed)
        throw new Error("A resposta ficou incompleta. Tente uma nova consulta quando desejar.");
      const result = outputSchema.parse(JSON.parse(text));
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin
        .from("ai_usage_logs")
        .update({
          status: "completed",
          input_tokens: inputTokens,
          output_tokens: outputTokens,
          estimated_credits: inputTokens * 0.00004 + outputTokens * 0.0002,
        })
        .eq("id", usageId)
        .eq("user_id", context.userId);
      if (data.saveHistory) {
        if (!conversationId) {
          const { data: c, error } = await context.supabase
            .from("ai_conversations")
            .insert({ user_id: context.userId, tool: data.tool, title: data.message.slice(0, 100) })
            .select("id")
            .single();
          if (error) throw new Error("Não foi possível salvar a conversa.");
          conversationId = c.id;
        }
        const { error } = await context.supabase.from("ai_messages").insert([
          { conversation_id: conversationId, role: "user", content: data.message },
          { conversation_id: conversationId, role: "assistant", content: result.answer },
        ]);
        if (error) throw new Error("Resposta recebida, mas o histórico não pôde ser salvo.");
      }
      return { ...result, conversationId: conversationId ?? null };
    } catch (error) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin
        .from("ai_usage_logs")
        .update({ status: "failed" })
        .eq("id", usageId)
        .eq("user_id", context.userId);
      if (error instanceof GatewayError) {
        console.error("Conecta AI", error.code, error.ids);
        throw new Error(
          error.httpStatus === 402
            ? "A IA está sem saldo disponível. A consulta não será reenviada automaticamente."
            : "A IA não concluiu esta consulta. Seu texto foi preservado; não repetiremos a solicitação automaticamente.",
        );
      }
      throw error;
    }
  });

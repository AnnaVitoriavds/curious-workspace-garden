import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Ctx = { supabase: SupabaseClient<Database>; userId: string };

/** Reserves one daily AI request, runs one structured model call and records usage. Never retried automatically. */
export async function runStructured<T>(
  context: Ctx,
  opts: {
    tool: string;
    instructions: string;
    input: { role: "user" | "assistant"; content: string }[];
    name: string;
    schema: Record<string, unknown>;
    parse: (v: unknown) => T;
  },
): Promise<T> {
  const { data: usageId, error: limitError } = await context.supabase.rpc("reserve_ai_request", {
    _tool: opts.tool,
  });
  if (limitError || !usageId)
    throw new Error(
      limitError?.message.includes("20")
        ? "Você atingiu o limite diário de 20 solicitações à IA."
        : "Não foi possível iniciar a consulta.",
    );
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      reasoning: { effort: "low" },
      max_output_tokens: 5000,
      instructions: opts.instructions,
      input: opts.input,
      text: { format: { type: "json_schema", name: opts.name, strict: true, schema: opts.schema } },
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
    if (!completed) throw new Error("A resposta da IA ficou incompleta. Tente novamente quando desejar.");
    const result = opts.parse(JSON.parse(text));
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
    return result;
  } catch (error) {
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
          : "A IA não concluiu esta consulta. Seus dados foram preservados; tente novamente quando desejar.",
      );
    }
    throw error;
  }
}

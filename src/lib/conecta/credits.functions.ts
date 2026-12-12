import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { backOrigin, mercadopago, notificationUrl } from "./payments.server";

export const startCreditCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ origin: z.string().max(200).optional() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const amount = 19.90;
    const credits = 100;

    const ins = await supabaseAdmin
      .from("credit_purchases")
      .insert({
        user_id: context.userId,
        amount,
        credits,
        currency: "BRL",
        status: "pending",
      })
      .select("*")
      .single();

    if (ins.error || !ins.data) throw new Error("Não foi possível iniciar a compra de créditos.");
    const row = ins.data;

    const origin = backOrigin(data.origin);
    const back = `${origin}/ia?pagamento=retorno`;
    const host = new URL(getRequest().url).host;

    const pref = (await mercadopago("checkout/preferences", {
      method: "POST",
      idempotencyKey: `credits-${row.id}-${row.attempt ?? 1}`,
      body: {
        items: [{
          title: `Pacote Extra Conecta IA (${credits} consultas)`.slice(0, 250),
          quantity: 1,
          unit_price: amount,
          currency_id: "BRL",
        }],
        external_reference: `credits:${row.id}`,
        notification_url: notificationUrl(host),
        back_urls: { success: back, pending: back, failure: back },
        auto_return: "approved",
      },
    })) as { id: string; init_point: string };

    await supabaseAdmin.from("credit_purchases").update({ mp_preference_id: pref.id }).eq("id", row.id);
    return { url: pref.init_point };
  });

export const useCreditWallet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ tool: z.string() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: res, error } = await supabaseAdmin.rpc("reserve_ai_request", {
      _tool: data.tool,
    });
    if (error) throw new Error(error.message);
    return { success: true, usageId: res };
  });

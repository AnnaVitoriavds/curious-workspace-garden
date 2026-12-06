import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { calculatePrice, pricingSchema } from "./pricing";
export const savePricing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ title: z.string().trim().min(1).max(160), inputs: pricingSchema }))
  .handler(async ({ data, context }) => {
    const result = calculatePrice(data.inputs);
    const { data: simulation, error } = await context.supabase
      .from("pricing_simulations")
      .insert({ user_id: context.userId, title: data.title, inputs: data.inputs, result })
      .select("id")
      .single();
    if (error) throw new Error("Não foi possível salvar a simulação.");
    return simulation;
  });

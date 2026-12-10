import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { backOrigin, mercadopago, notificationUrl, syncByReference } from "./payments.server";

export const startFeeCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ contractId: z.string().uuid(), origin: z.string().max(200).optional() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: c, error } = await context.supabase
      .from("contracts")
      .select("id,hirer_id,status,title,fee_amount")
      .eq("id", data.contractId)
      .maybeSingle();
    if (error || !c) throw new Error("Contrato não encontrado.");
    if (c.hirer_id !== context.userId) throw new Error("Só quem contrata paga a taxa.");
    if (c.status !== "active") throw new Error("O contrato precisa estar ativo.");
    const amount = Number(c.fee_amount);
    if (!(amount > 0)) throw new Error("Este contrato não tem taxa a pagar.");

    let { data: row } = await supabaseAdmin.from("contract_payments").select("*").eq("contract_id", c.id).maybeSingle();
    if (row?.status === "paid") throw new Error("A taxa deste contrato já foi paga.");
    if (!row) {
      const ins = await supabaseAdmin
        .from("contract_payments")
        .insert({ contract_id: c.id, hirer_id: c.hirer_id, amount, currency: "BRL" })
        .select("*")
        .single();
      if (ins.error) throw new Error("Não foi possível iniciar o pagamento.");
      row = ins.data;
    } else {
      const upd = await supabaseAdmin
        .from("contract_payments")
        .update({ attempt: row.attempt + 1, updated_at: new Date().toISOString() })
        .eq("id", row.id)
        .select("*")
        .single();
      if (upd.data) row = upd.data;
    }
    const origin = backOrigin(data.origin);
    const back = `${origin}/contratos?id=${c.id}&pagamento=retorno`;
    const host = new URL(getRequest().url).host;
    const pref = (await mercadopago("checkout/preferences", {
      method: "POST",
      idempotencyKey: `fee-${row.id}-${row.attempt}`,
      body: {
        items: [{ title: `Taxa de intermediação — ${c.title}`.slice(0, 250), quantity: 1, unit_price: amount, currency_id: "BRL" }],
        external_reference: row.id,
        notification_url: notificationUrl(host),
        back_urls: { success: back, pending: back, failure: back },
        auto_return: "approved",
      },
    })) as { id: string; init_point: string };
    await supabaseAdmin.from("contract_payments").update({ mp_preference_id: pref.id }).eq("id", row.id);
    return { url: pref.init_point };
  });

export const checkFeePayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ contractId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: row } = await context.supabase
      .from("contract_payments")
      .select("id,status")
      .eq("contract_id", data.contractId)
      .maybeSingle();
    if (!row) return { status: "none" as const };
    if (row.status === "pending") await syncByReference(row.id);
    const { data: again } = await context.supabase.from("contract_payments").select("status").eq("id", row.id).single();
    return { status: (again?.status ?? row.status) as "pending" | "paid" | "refunded" };
  });

export const startJobFeeCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      opportunityId: z.string().uuid(),
      hiredName: z.string().trim().min(2).max(120),
      origin: z.string().max(200).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: o } = await supabaseAdmin
      .from("opportunities")
      .select("id,owner_id,category,title,job_salary,job_fee_rate,job_fee_amount")
      .eq("id", data.opportunityId)
      .maybeSingle();
    if (!o || o.category !== "empregos") throw new Error("Vaga não encontrada.");
    if (o.owner_id !== context.userId) throw new Error("Só a empresa dona da vaga paga a taxa.");
    const amount = Number(o.job_fee_amount);
    if (!(amount > 0) || !o.job_salary || !o.job_fee_rate) throw new Error("Esta vaga não tem salário informado.");

    let { data: row } = await supabaseAdmin.from("job_fee_payments").select("*").eq("opportunity_id", o.id).maybeSingle();
    if (row?.status === "paid") throw new Error("A taxa desta vaga já foi paga.");
    if (!row) {
      const ins = await supabaseAdmin
        .from("job_fee_payments")
        .insert({ opportunity_id: o.id, hirer_id: o.owner_id, hired_name: data.hiredName, salary: o.job_salary, fee_rate: o.job_fee_rate, amount })
        .select("*")
        .single();
      if (ins.error) throw new Error("Não foi possível registrar a contratação.");
      row = ins.data;
    } else {
      const upd = await supabaseAdmin
        .from("job_fee_payments")
        .update({ attempt: row.attempt + 1, hired_name: data.hiredName, updated_at: new Date().toISOString() })
        .eq("id", row.id)
        .select("*")
        .single();
      if (upd.data) row = upd.data;
    }
    const back = `${backOrigin(data.origin)}/contratos?vaga=${o.id}&pagamento=retorno`;
    const host = new URL(getRequest().url).host;
    const pref = (await mercadopago("checkout/preferences", {
      method: "POST",
      idempotencyKey: `job-${row.id}-${row.attempt}`,
      body: {
        items: [{ title: `Taxa de contratação — ${o.title}`.slice(0, 250), quantity: 1, unit_price: Number(row.amount), currency_id: "BRL" }],
        external_reference: `job:${row.id}`,
        notification_url: notificationUrl(host),
        back_urls: { success: back, pending: back, failure: back },
        auto_return: "approved",
      },
    })) as { id: string; init_point: string };
    await supabaseAdmin.from("job_fee_payments").update({ mp_preference_id: pref.id }).eq("id", row.id);
    return { url: pref.init_point };
  });

export const checkJobFeePayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ opportunityId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: row } = await context.supabase
      .from("job_fee_payments")
      .select("id,status")
      .eq("opportunity_id", data.opportunityId)
      .maybeSingle();
    if (!row) return { status: "none" as const };
    if (row.status === "pending") await syncByReference(`job:${row.id}`);
    const { data: again } = await context.supabase.from("job_fee_payments").select("status").eq("id", row.id).single();
    return { status: (again?.status ?? row.status) as "pending" | "paid" | "refunded" };
  });

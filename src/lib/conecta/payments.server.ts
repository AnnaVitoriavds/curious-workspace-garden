import { supabaseAdmin } from "@/integrations/supabase/client.server";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/mercadopago";
export const PUBLISHED_ORIGIN = "https://curious-workspace-garden.lovable.app";
const DEV_HOOK = "https://project--be74ec36-5bfa-4337-b19d-6b5c94c378ab-dev.lovable.app/api/public/mercadopago-webhook";
const LIVE_HOOK = "https://project--be74ec36-5bfa-4337-b19d-6b5c94c378ab.lovable.app/api/public/mercadopago-webhook";

export async function mercadopago(path: string, init: { method?: string; body?: unknown; idempotencyKey?: string } = {}) {
  const key = process.env["LOVABLE_API_KEY"];
  const conn = process.env["MERCADOPAGO_CONNECTION_KEY"];
  if (!key || !conn) throw new Error("Mercado Pago não está configurado.");
  const res = await fetch(`${GATEWAY_URL}/${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      "X-Connection-Api-Key": conn,
      "Content-Type": "application/json",
      ...(init.idempotencyKey ? { "X-Idempotency-Key": init.idempotencyKey } : {}),
    },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error(`Mercado Pago ${path} failed [${res.status}]: ${text}`);
    throw new Error(`Mercado Pago ${path} failed [${res.status}]`);
  }
  return res.json();
}

export function backOrigin(origin: string | undefined) {
  return origin === PUBLISHED_ORIGIN ? origin : PUBLISHED_ORIGIN;
}

export function notificationUrl(requestHost: string) {
  return /localhost|id-preview--|-dev\.lovable\.app|^127\./.test(requestHost) ? DEV_HOOK : LIVE_HOOK;
}

type MpPayment = {
  id: number;
  status: string;
  currency_id: string;
  transaction_amount: number;
  external_reference: string | null;
};

/** Fetches a payment from Mercado Pago and updates the matching fee row. Returns true when it changed a row. */
export async function confirmPayment(paymentId: string): Promise<boolean> {
  const p = (await mercadopago(`v1/payments/${paymentId}`)) as MpPayment;
  return applyPayment(p);
}

export async function applyPayment(p: MpPayment): Promise<boolean> {
  if (!p.external_reference) return false;
  const isJob = p.external_reference.startsWith("job:");
  const table = isJob ? "job_fee_payments" : "contract_payments";
  const ref = isJob ? p.external_reference.slice(4) : p.external_reference;
  if (!/^[0-9a-f-]{36}$/.test(ref)) return false;
  const { data: row, error } = await supabaseAdmin
    .from(table)
    .select("id,amount,currency,status,mp_payment_id")
    .eq("id", ref)
    .maybeSingle();
  if (error) throw error;
  if (!row) return false;
  const id = String(p.id);
  if (p.status === "approved" && p.currency_id === row.currency && Math.abs(Number(p.transaction_amount) - Number(row.amount)) < 0.005) {
    const { data, error: e } = await supabaseAdmin
      .from(table)
      .update({ status: "paid", mp_payment_id: id, paid_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", row.id)
      .eq("status", "pending")
      .select("id");
    if (e) throw e;
    return (data ?? []).length > 0;
  }
  if ((p.status === "refunded" || p.status === "charged_back") && row.mp_payment_id === id) {
    const { data, error: e } = await supabaseAdmin
      .from(table)
      .update({ status: "refunded", updated_at: new Date().toISOString() })
      .eq("id", row.id)
      .eq("status", "paid")
      .select("id");
    if (e) throw e;
    return (data ?? []).length > 0;
  }
  return false;
}

export async function syncByReference(paymentRowId: string) {
  const r = (await mercadopago(
    `v1/payments/search?external_reference=${encodeURIComponent(paymentRowId)}&sort=date_created&criteria=desc`,
  )) as { results?: MpPayment[] };
  for (const p of r.results ?? []) {
    if (p.status === "approved") { await applyPayment(p); break; }
  }
}

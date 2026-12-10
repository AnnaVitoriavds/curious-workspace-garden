import { createFileRoute } from "@tanstack/react-router";
import { confirmPayment } from "@/lib/conecta/payments.server";

async function handle(request: Request) {
  const url = new URL(request.url);
  let body: Record<string, unknown> = {};
  try { body = (await request.clone().json()) as Record<string, unknown>; } catch { /* query-only notification */ }
  const type = url.searchParams.get("type") ?? url.searchParams.get("topic") ?? (body["type"] as string | undefined) ?? (body["topic"] as string | undefined);
  const bodyData = body["data"] as { id?: unknown } | undefined;
  const id = url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? (bodyData?.id != null ? String(bodyData.id) : null);
  if (type !== "payment" || !id || !/^\d+$/.test(id)) return new Response("ok");
  try {
    await confirmPayment(id);
    return new Response("ok");
  } catch (e) {
    if (String(e).includes("[404]")) return new Response("ok");
    console.error("mercadopago webhook", e);
    return new Response("error", { status: 500 });
  }
}

export const Route = createFileRoute("/api/public/mercadopago-webhook")({
  server: { handlers: { POST: ({ request }) => handle(request), GET: ({ request }) => handle(request) } },
});

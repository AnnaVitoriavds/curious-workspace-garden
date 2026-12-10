import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BriefcaseBusiness, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/conecta/pricing";
import { checkJobFeePayment, startJobFeeCheckout } from "@/lib/conecta/payments.functions";

/** Company's own job vacancies: register the hire and pay the salary-based fee through Mercado Pago. */
export function JobFees({ userId, focus, returning }: { userId: string; focus?: string | undefined; returning?: boolean }) {
  const qc = useQueryClient();
  const start = useServerFn(startJobFeeCheckout);
  const check = useServerFn(checkJobFeePayment);
  const [busy, setBusy] = useState<string | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const { data } = useQuery({
    queryKey: ["job-fees", userId],
    queryFn: async () => {
      const [jobs, pays] = await Promise.all([
        supabase.from("opportunities").select("id,title,job_salary,job_fee_rate,job_fee_amount,status")
          .eq("owner_id", userId).eq("category", "empregos").order("created_at", { ascending: false }),
        supabase.from("job_fee_payments").select("opportunity_id,status,hired_name,paid_at"),
      ]);
      if (jobs.error) throw jobs.error;
      return { jobs: jobs.data ?? [], pays: new Map((pays.data ?? []).map((p) => [p.opportunity_id, p])) };
    },
  });
  useEffect(() => {
    if (!focus || !returning) return;
    void check({ data: { opportunityId: focus } }).then((r) => {
      toast[r.status === "paid" ? "success" : "message"](
        r.status === "paid" ? "Taxa da vaga paga." : "Ainda não recebemos a confirmação. Use “Já paguei” em instantes.",
      );
      void qc.invalidateQueries({ queryKey: ["job-fees"] });
    });
  }, [focus, returning]);

  const jobs = data?.jobs ?? [];
  if (jobs.length === 0) return null;

  async function pay(id: string) {
    const hiredName = (names[id] ?? data?.pays.get(id)?.hired_name ?? "").trim();
    if (hiredName.length < 2) { toast.error("Informe o nome de quem foi contratado."); return; }
    setBusy(id);
    try {
      const { url } = await start({ data: { opportunityId: id, hiredName, origin: window.location.origin } });
      window.location.href = url;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível abrir o pagamento.");
      setBusy(null);
    }
  }
  async function verify(id: string) {
    setBusy(id);
    try {
      const r = await check({ data: { opportunityId: id } });
      toast[r.status === "paid" ? "success" : "message"](r.status === "paid" ? "Pagamento confirmado." : "Pagamento ainda não confirmado.");
      void qc.invalidateQueries({ queryKey: ["job-fees"] });
    } finally { setBusy(null); }
  }

  return (
    <section className="mt-8 grid gap-4" data-testid="job-fees">
      <div>
        <h2 className="text-xl font-semibold"><BriefcaseBusiness className="inline" size={18} /> Minhas vagas de emprego</h2>
        <p className="text-sm text-muted-foreground">
          Quando contratar alguém pela Conecta IA, registre a contratação e pague a taxa sobre o primeiro salário
          (até R$ 2.000 = 20%, até R$ 5.000 = 30%, acima = 40%).
        </p>
      </div>
      {jobs.map((j) => {
        const p = data?.pays.get(j.id);
        return (
          <article key={j.id} className={`opportunity-card ${j.id === focus ? "ring-2 ring-primary" : ""}`}>
            <h3 className="truncate">{j.title}</h3>
            {j.job_salary ? (
              <p className="text-sm">
                Salário {money(Number(j.job_salary))} · taxa {Number(j.job_fee_rate)}% = <strong>{money(Number(j.job_fee_amount))}</strong>
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">Vaga sem salário informado.</p>
            )}
            {p?.status === "paid" ? (
              <p className="text-sm font-semibold text-primary"><ShieldCheck size={14} className="inline" /> Taxa paga · contratado(a): {p.hired_name}</p>
            ) : j.job_salary ? (
              <div className="grid gap-2 sm:flex">
                <input
                  className="field min-w-0 flex-1"
                  placeholder="Nome de quem foi contratado"
                  aria-label="Nome de quem foi contratado"
                  maxLength={120}
                  value={names[j.id] ?? p?.hired_name ?? ""}
                  onChange={(e) => setNames((n) => ({ ...n, [j.id]: e.target.value }))}
                />
                <Button disabled={busy === j.id} onClick={() => void pay(j.id)}>Pagar taxa de {money(Number(j.job_fee_amount))}</Button>
                {p && <Button variant="outline" disabled={busy === j.id} onClick={() => void verify(j.id)}>Já paguei</Button>}
              </div>
            ) : null}
          </article>
        );
      })}
    </section>
  );
}

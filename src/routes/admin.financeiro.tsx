import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/conecta/pricing";
import { dateTime } from "@/components/conecta/terms-body";

export const Route = createFileRoute("/admin/financeiro")({ component: AdminFinance });

const statusLabel: Record<string, string> = { paid: "Pago", pending: "Aguardando", refunded: "Estornado" };

function AdminFinance() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-finance"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_finance_report");
      if (error) throw error;
      return data ?? [];
    },
  });
  const rows = data ?? [];
  const sum = (st: string) => rows.filter((r) => r.status === st).reduce((a, r) => a + Number(r.amount), 0);
  const month = new Date().toISOString().slice(0, 7);
  const monthPaid = rows
    .filter((r) => r.status === "paid" && (r.paid_at ?? "").startsWith(month))
    .reduce((a, r) => a + Number(r.amount), 0);

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="admin-title">Financeiro</h1>
        <p className="admin-muted">Todo dinheiro que entrou pela Conecta IA (taxas de contratos e de vagas pagas pelo Mercado Pago), com contrato e contratante.</p>
      </div>
      {error ? (
        <div className="admin-panel">Você não tem acesso a esta área ou houve um erro ao carregar.</div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              ["Total recebido", money(sum("paid"))],
              ["Recebido neste mês", money(monthPaid)],
              ["Aguardando pagamento", money(sum("pending"))],
              ["Estornado", money(sum("refunded"))],
            ].map(([l, v]) => (
              <div key={l} className="admin-panel">
                <p className="admin-muted text-sm">{l}</p>
                <p className="text-2xl font-semibold">{isLoading ? "…" : v}</p>
              </div>
            ))}
          </div>
          <div className="admin-panel overflow-x-auto">
            {isLoading ? (
              <p>Carregando…</p>
            ) : rows.length === 0 ? (
              <p className="admin-muted">Ainda não há pagamentos. Eles aparecem aqui assim que alguém pagar uma taxa.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    <th className="p-2">Data</th><th className="p-2">Tipo</th><th className="p-2">Contrato ou vaga</th><th className="p-2">Contratante</th>
                    <th className="p-2">Valor</th><th className="p-2">Situação</th><th className="p-2">Nº Mercado Pago</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.payment_id} className="border-t border-border">
                      <td className="p-2">{dateTime(r.paid_at ?? r.created_at)}</td>
                      <td className="p-2">{r.kind === "vaga" ? "Vaga de emprego" : "Contrato"}</td>
                      <td className="p-2">{r.contract_title}</td>
                      <td className="p-2">{r.hirer_name}</td>
                      <td className="p-2">{money(Number(r.amount))}</td>
                      <td className="p-2">{statusLabel[r.status] ?? r.status}</td>
                      <td className="p-2">{r.mp_payment_id ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}

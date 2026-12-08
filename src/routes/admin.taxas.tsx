import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useFeeBrackets } from "@/components/conecta/use-fee-brackets";
import { describeFeeBrackets, feeBracketErrors, type FeeBracket } from "@/lib/conecta/pricing";

export const Route = createFileRoute("/admin/taxas")({ component: AdminFees });

type Row = { upTo: string; rate: string };
const toRows = (b: FeeBracket[]): Row[] => b.map((x) => ({ upTo: x.upTo === null ? "" : String(x.upTo), rate: String(x.rate) }));
const num = (v: string) => Number(v.replace(",", "."));

function AdminFees() {
  const qc = useQueryClient();
  const { brackets, loaded } = useFeeBrackets();
  const [rows, setRows] = useState<Row[]>(() => toRows(brackets));
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (loaded) setRows(toRows(brackets));
  }, [loaded, brackets]);

  const parsed: FeeBracket[] = rows.map((r, i) => ({
    upTo: i === rows.length - 1 ? null : r.upTo.trim() === "" ? Number.NaN : num(r.upTo),
    rate: r.rate.trim() === "" ? Number.NaN : num(r.rate),
  }));
  const errors = feeBracketErrors(parsed);

  async function save() {
    if (errors.length) { toast.error(errors[0] ?? "Revise as faixas."); return; }
    if (!window.confirm("Salvar as novas faixas? Elas valem para novos contratos; contratos já gerados mantêm a taxa congelada.")) return;
    setBusy(true);
    const { error } = await supabase.rpc("admin_set_fee_brackets", {
      _brackets: parsed.map((b) => ({ up_to: b.upTo, rate: b.rate })),
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Faixas de taxa atualizadas.");
    void qc.invalidateQueries({ queryKey: ["fee-brackets"] });
  }

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="admin-title">Conecta SmartFee</h1>
        <p className="admin-muted">
          Faixas da taxa de intermediação paga por quem contrata, pelo valor do serviço. Prestadores nunca pagam.
          Cada alteração fica na auditoria.
        </p>
      </div>
      <div className="admin-panel grid gap-3">
        {rows.map((r, i) => {
          const last = i === rows.length - 1;
          return (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
              <label className="field-label">
                {last ? "Acima do limite anterior" : `Faixa ${i + 1}: até (R$)`}
                <input
                  className="field"
                  inputMode="decimal"
                  disabled={last}
                  value={last ? "Sem limite" : r.upTo}
                  onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, upTo: e.target.value } : x)))}
                />
              </label>
              <label className="field-label">
                Taxa (%)
                <input
                  className="field"
                  inputMode="decimal"
                  value={r.rate}
                  onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, rate: e.target.value } : x)))}
                />
              </label>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remover faixa ${i + 1}`}
                disabled={rows.length <= 1}
                onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </Button>
            </div>
          );
        })}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={rows.length >= 10}
            onClick={() => setRows((rs) => [...rs.slice(0, -1), { upTo: "", rate: "" }, ...rs.slice(-1)])}
          >
            <Plus /> Adicionar faixa
          </Button>
          <Button disabled={busy || !!errors.length} onClick={() => void save()}>
            <Save /> Salvar faixas
          </Button>
        </div>
        {errors.length ? (
          <p className="admin-error">{errors[0]}</p>
        ) : (
          <p className="admin-muted">Como fica para os usuários: {describeFeeBrackets(parsed)}.</p>
        )}
        <p className="admin-muted">
          Taxas entre 0% e 30%. O cálculo é feito pelo sistema com regras fixas; a inteligência artificial não define
          percentuais.
        </p>
      </div>
    </div>
  );
}

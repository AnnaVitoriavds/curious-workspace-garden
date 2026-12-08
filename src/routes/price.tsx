import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calculator,
  Save,
  FileText,
  AlertTriangle,
  ArrowUpRight,
  Trash2,
  Copy,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/conecta/session";
import { Assistant } from "@/components/conecta/assistant";
import { useFeeBrackets } from "@/components/conecta/use-fee-brackets";
import {
  calculatePrice,
  initialPricing,
  money,
  hirerFee,
  describeFeeBrackets,
  pricingSchema,
  type PricingInput,
} from "@/lib/conecta/pricing";
import { pageHead } from "@/lib/conecta/meta";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { savePricing } from "@/lib/conecta/pricing.functions";
export const Route = createFileRoute("/price")({
  head: () =>
    pageHead(
      "Conecta Price IA",
      "Calcule preços sustentáveis, custos, impostos, margem e parcelas com matemática transparente e orientação de IA.",
    ),
  component: PricePage,
});
function PricePage() {
  const { user, signIn } = useSession();
  const qc = useQueryClient();
  const saveValidated = useServerFn(savePricing);
  const [values, setValues] = useState<PricingInput>(initialPricing);
  const { brackets } = useFeeBrackets();
  const [title, setTitle] = useState("Meu próximo projeto");
  const [saving, setSaving] = useState(false);
  const parsed = pricingSchema.safeParse(values);
  const result = parsed.success ? calculatePrice(parsed.data) : null;
  const { data: history = [] } = useQuery({
    queryKey: ["pricing", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pricing_simulations")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return data ?? [];
    },
  });
  function update(k: keyof PricingInput, n: number) {
    setValues((v) => ({ ...v, [k]: n }));
  }
  async function save() {
    if (!user) {
      signIn();
      return;
    }
    if (!result || !title.trim()) {
      toast.error("Verifique os valores e dê um nome ao projeto.");
      return;
    }
    setSaving(true);
    try {
      await saveValidated({ data: { title: title.trim().slice(0, 160), inputs: values } });
      qc.invalidateQueries({ queryKey: ["pricing"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Simulação salva na sua conta.");
    } catch {
      toast.error("Não foi possível salvar a simulação. Revise os valores e tente novamente.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Calculator size={14} /> O VALOR DO SEU TRABALHO
          </div>
          <h1>
            Conecta Price <span className="text-primary">IA</span>
          </h1>
          <p>Um preço sustentável começa com números claros.</p>
        </div>
        <Button disabled={saving || !result} onClick={save}>
          <Save />
          {saving ? "Salvando…" : "Salvar simulação"}
        </Button>
      </div>
      <div className="price-layout">
        <section className="price-inputs">
          <div className="section-heading">
            <h2>Vamos aos números</h2>
            <span className="muted-chip">Simulação editável</span>
          </div>
          <label className="field-label">
            Nome do projeto
            <input
              className="field"
              value={title}
              maxLength={160}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <div className="field-grid">
            {[
              {
                key: "hours" as const,
                label: "Horas estimadas",
                suffix: "h",
                max: 10000,
                min: 0.5,
              },
              { key: "rate" as const, label: "Valor por hora", suffix: "R$", max: 100000, min: 0 },
              {
                key: "costs" as const,
                label: "Outros custos",
                suffix: "R$",
                max: 10000000,
                min: 0,
              },
              { key: "installments" as const, label: "Parcelas", suffix: "×", max: 24, min: 1 },
            ].map((f) => (
              <label key={f.key} className="field-label">
                {f.label}
                <div className="numeric-field">
                  <span>{f.suffix}</span>
                  <input
                    type="number"
                    min={f.min}
                    max={f.max}
                    step={f.key === "installments" ? 1 : 0.5}
                    value={values[f.key]}
                    onChange={(e) => update(f.key, Number(e.target.value))}
                  />
                </div>
              </label>
            ))}
          </div>
          <div className="slider-group">
            {[
              { key: "margin" as const, label: "Margem de lucro", max: 80 },
              { key: "tax" as const, label: "Impostos estimados", max: 40 },
              { key: "commission" as const, label: "Comissão", max: 40 },
              { key: "discount" as const, label: "Desconto", max: 80 },
            ].map((f) => (
              <label key={f.key} className="slider-label">
                <span>
                  {f.label}
                  <strong>{values[f.key]}%</strong>
                </span>
                <input
                  aria-label={f.label}
                  type="range"
                  min="0"
                  max={f.max}
                  value={values[f.key]}
                  onChange={(e) => update(f.key, Number(e.target.value))}
                />
              </label>
            ))}
          </div>
          <p className="form-note">
            Informe seus próprios custos. Impostos e comissão são premissas editáveis, não taxas
            oficiais da plataforma.
          </p>
        </section>
        <section className="price-summary">
          <div className="summary-header">
            <span className="tool-icon mint">
              <Calculator />
            </span>
            <span>SEU PREÇO RECOMENDADO</span>
          </div>
          {result ? (
            <>
              <h2>{money(result.total)}</h2>
              <p>
                {values.installments} {values.installments === 1 ? "parcela" : "parcelas"} de{" "}
                {money(result.installment)}
              </p>
              <div className="price-breakdown">
                <div>
                  <span>Mão de obra e custos</span>
                  <strong>{money(result.cost)}</strong>
                </div>
                <div>
                  <span>Impostos e comissão</span>
                  <strong>{money(result.deductions)}</strong>
                </div>
                <div>
                  <span>Lucro estimado</span>
                  <strong className={result.profit < 0 ? "text-destructive" : "text-success"}>
                    {money(result.profit)}
                  </strong>
                </div>
                <div>
                  <span>Preço mínimo sustentável</span>
                  <strong>{money(result.minimum)}</strong>
                </div>
              </div>
              <div className="price-breakdown">
                <div>
                  <span>Taxa paga por quem contrata ({hirerFee(result.total, brackets).rate}%)</span>
                  <strong>{money(hirerFee(result.total, brackets).fee)}</strong>
                </div>
                <div>
                  <span>Total para quem contrata</span>
                  <strong>{money(hirerFee(result.total, brackets).hirerTotal)}</strong>
                </div>
              </div>
              <p className="form-note">
                Você recebe o valor integral. A taxa é paga só por quem contrata: {describeFeeBrackets(brackets)}.
              </p>
              <div className="margin-comparison">
                <div>
                  <span>Margem efetiva</span>
                  <strong>{result.actualMargin}%</strong>
                </div>
                <div>
                  <span>Markup</span>
                  <strong>{result.markup}%</strong>
                </div>
              </div>
              {result.belowMinimum && (
                <div className="price-warning">
                  <AlertTriangle size={18} />
                  <span>
                    O desconto deixa seu preço abaixo do necessário para cobrir os custos.
                  </span>
                </div>
              )}
              <Button variant="outline" className="w-full mt-5" onClick={() => window.print()}>
                <Download />
                Exportar / imprimir PDF
              </Button>
              <Button asChild variant="link" className="w-full mt-2">
                <Link to="/ia" search={{ tool: "Proposta" }}>
                  Preparar proposta comercial <ArrowUpRight />
                </Link>
              </Button>
              <p className="form-note">
                Preço = custos ÷ (1 − margem − impostos − comissão). Desconto aplicado ao valor
                final.
              </p>
            </>
          ) : (
            <p className="text-destructive">
              {parsed.error?.issues[0]?.message ?? "Revise os valores."}
            </p>
          )}
        </section>
      </div>
      <div className="section-heading mt-8">
        <div>
          <h2>Mais contexto. Uma estimativa melhor.</h2>
          <p>Conte o escopo, os entregáveis e o prazo para receber orientação da IA.</p>
        </div>
      </div>
      <Assistant tool="Price" />
      <section className="mt-8">
        <div className="section-heading">
          <h2>Suas simulações</h2>
          <span className="muted-chip">{history.length} salvas</span>
        </div>
        {!history.length ? (
          <div className="simple-empty">
            <FileText />
            <p>
              {user
                ? "Você ainda não salvou uma simulação."
                : "Entre para guardar e retomar seus orçamentos."}
            </p>
            {!user && (
              <Button variant="outline" onClick={signIn}>
                Entrar na minha conta
              </Button>
            )}
          </div>
        ) : (
          <div className="history-table">
            {history.map((s) => (
              <div key={s.id} className="history-row">
                <div>
                  <strong>{s.title}</strong>
                  <p>{new Date(s.created_at).toLocaleDateString("pt-BR")}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Abrir e editar simulação"
                  aria-label={`Abrir ${s.title}`}
                  onClick={() => {
                    const p = pricingSchema.safeParse(s.inputs);
                    if (p.success) {
                      setValues(p.data);
                      setTitle(s.title);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                >
                  <FileText />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Duplicar"
                  aria-label={`Duplicar ${s.title}`}
                  onClick={async () => {
                    if (!user) return;
                    const p = pricingSchema.safeParse(s.inputs);
                    if (!p.success) {
                      toast.error("Esta simulação contém valores inválidos.");
                      return;
                    }
                    try {
                      await saveValidated({
                        data: { title: `${s.title.slice(0, 150)} (cópia)`, inputs: p.data },
                      });
                      qc.invalidateQueries({ queryKey: ["pricing"] });
                    } catch {
                      toast.error("Não foi possível duplicar.");
                    }
                  }}
                >
                  <Copy />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Excluir simulação"
                  aria-label={`Excluir ${s.title}`}
                  onClick={async () => {
                    if (!window.confirm("Excluir esta simulação?")) return;
                    const { error } = await supabase
                      .from("pricing_simulations")
                      .delete()
                      .eq("id", s.id);
                    if (error) toast.error("Não foi possível excluir.");
                    else qc.invalidateQueries({ queryKey: ["pricing"] });
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

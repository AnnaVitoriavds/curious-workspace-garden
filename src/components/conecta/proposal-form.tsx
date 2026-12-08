import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/conecta/pricing";
import { proposalSchema } from "@/lib/conecta/proposals";

export function ProposalForm({
  opportunityId,
  suggestedAmount,
  onCancel,
  onSent,
}: {
  opportunityId: string;
  suggestedAmount: number;
  onCancel: () => void;
  onSent: () => void;
}) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    amount: suggestedAmount > 0 ? suggestedAmount : 0,
    days: 7,
    scope: "",
    deliverables: "",
    message: "",
  });
  async function send() {
    const parsed = proposalSchema.safeParse(form);
    if (!parsed.success) {
      toast.error("Informe valor, prazo, escopo (mín. 10 caracteres) e entregáveis.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("submit_proposal", {
      _opportunity: opportunityId,
      _amount: parsed.data.amount,
      _days: parsed.data.days,
      _scope: parsed.data.scope,
      _deliverables: parsed.data.deliverables,
      _message: parsed.data.message,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Não foi possível enviar a proposta.");
      return;
    }
    qc.invalidateQueries({ queryKey: ["proposals"] });
    toast.success("Proposta enviada. Acompanhe em Propostas.");
    onSent();
  }
  return (
    <div className="grid gap-3 border-t border-border pt-4">
      <strong className="text-sm">Sua proposta</strong>
      <div className="field-grid">
        <label className="field-label">
          Valor do serviço (R$)
          <input
            type="number"
            min="1"
            className="field"
            value={form.amount}
            onChange={(e) => setForm((f) => ({ ...f, amount: Number(e.target.value) }))}
          />
        </label>
        <label className="field-label">
          Prazo de entrega (dias)
          <input
            type="number"
            min="1"
            max="730"
            className="field"
            value={form.days}
            onChange={(e) => setForm((f) => ({ ...f, days: Math.trunc(Number(e.target.value)) }))}
          />
        </label>
      </div>
      <label className="field-label">
        Escopo
        <textarea
          className="field min-h-24"
          maxLength={4000}
          value={form.scope}
          onChange={(e) => setForm((f) => ({ ...f, scope: e.target.value }))}
        />
      </label>
      <label className="field-label">
        Entregáveis
        <textarea
          className="field min-h-16"
          maxLength={2000}
          value={form.deliverables}
          onChange={(e) => setForm((f) => ({ ...f, deliverables: e.target.value }))}
        />
      </label>
      <label className="field-label">
        Apresentação profissional (opcional)
        <textarea
          className="field min-h-16"
          maxLength={2000}
          value={form.message}
          onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
        />
      </label>
      <p className="form-note">
        Enviar propostas é gratuito. Você recebe {form.amount > 0 ? money(form.amount) : "o valor"}{" "}
        integral; a taxa da plataforma é paga só por quem contrata. Depois de aceita, o contrato
        só vale com o aceite das duas partes, e nenhuma cobrança é automática.
      </p>
      <div className="flex gap-2">
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          Voltar
        </Button>
        <Button className="flex-1" onClick={send} disabled={busy}>
          <Send />
          {busy ? "Enviando…" : "Enviar proposta"}
        </Button>
      </div>
    </div>
  );
}

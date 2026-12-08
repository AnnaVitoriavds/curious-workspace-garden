import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useStaff } from "@/components/conecta/use-staff";
import { canOpen, moderationReasonLabel, warningLevelLabel } from "@/lib/conecta/admin";
import { modeLabel, type ConnectionMode } from "@/lib/conecta/connections";

export const Route = createFileRoute("/admin/moderacao")({
  validateSearch: (s: Record<string, unknown>) => ({
    situacao: typeof s["situacao"] === "string" ? s["situacao"] : "",
  }),
  component: AdminModeration,
});

const statusLabel: Record<string, string> = {
  open: "Aberta",
  appealed: "Contestada",
  confirmed: "Confirmada",
  dismissed: "Bloqueio indevido",
};

function AdminModeration() {
  const { situacao } = Route.useSearch();
  const navigate = useNavigate({ from: "/admin/moderacao" });
  const staff = useStaff();
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const allowed = canOpen(staff.data?.role ?? null, "moderation");
  const q = useQuery({
    queryKey: ["admin", "incidents", situacao],
    enabled: allowed,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_list_incidents", { _status: situacao });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
  if (!allowed) return <p className="admin-muted">Seu cargo não acessa a moderação.</p>;
  async function review(id: string, decision: "confirmed" | "dismissed") {
    const { error } = await supabase.rpc("admin_review_incident", {
      _incident: id,
      _decision: decision,
      _note: notes[id] ?? "",
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(
      decision === "confirmed" ? "Ocorrência confirmada." : "Bloqueio marcado como indevido.",
    );
    void qc.invalidateQueries({ queryKey: ["admin"] });
  }
  return (
    <div className="grid gap-4">
      <div className="admin-head-row">
        <h1 className="admin-title">Moderação de contatos externos</h1>
        <select
          value={situacao}
          aria-label="Situação"
          onChange={(e) => void navigate({ search: { situacao: e.target.value } })}
        >
          <option value="">Todas</option>
          <option value="open">Abertas</option>
          <option value="appealed">Contestadas</option>
          <option value="confirmed">Confirmadas</option>
          <option value="dismissed">Indevidas</option>
        </select>
      </div>
      <p className="admin-muted">
        Mensagens bloqueadas em conversas de freelancer e serviços. A plataforma orienta, adverte e
        encaminha para revisão; suspensões dependem sempre de decisão humana.
      </p>
      {q.isLoading ? (
        <p className="admin-muted">Carregando…</p>
      ) : q.error ? (
        <p className="admin-error">{q.error.message}</p>
      ) : !q.data?.length ? (
        <div className="admin-panel">
          <p className="admin-muted">
            Nenhuma ocorrência registrada{situacao ? " com essa situação" : ""}.
          </p>
        </div>
      ) : (
        q.data.map((i) => (
          <article key={i.id} className="admin-panel admin-incident">
            <header>
              <strong>{i.user_name || "Usuário"}</strong>
              <span className={`admin-status is-${i.status}`}>
                {statusLabel[i.status] ?? i.status}
              </span>
              <span className="admin-muted text-xs">
                {new Date(i.created_at).toLocaleString("pt-BR")} ·{" "}
                {i.mode ? (modeLabel[i.mode as ConnectionMode] ?? i.mode) : "Conversa"} ·{" "}
                {Number(i.user_incidents)} ocorrência(s) da pessoa
              </span>
            </header>
            <p>
              <b>{moderationReasonLabel[i.reason] ?? i.reason}</b> ·{" "}
              {warningLevelLabel[i.warning_level] ?? i.warning_level}
            </p>
            <blockquote>{i.content}</blockquote>
            {i.appeal && (
              <p>
                <b>Contestação:</b> {i.appeal}
              </p>
            )}
            {i.decision_note && (
              <p className="admin-muted">
                <b>Decisão:</b> {i.decision_note}
              </p>
            )}
            {(i.status === "open" || i.status === "appealed") && (
              <div className="admin-incident-actions">
                <input
                  value={notes[i.id] ?? ""}
                  onChange={(e) => setNotes((n) => ({ ...n, [i.id]: e.target.value }))}
                  placeholder="Observação da decisão (opcional)"
                  aria-label="Observação da decisão"
                  maxLength={1000}
                />
                <Button size="sm" onClick={() => void review(i.id, "confirmed")}>
                  Confirmar violação
                </Button>
                <Button size="sm" variant="outline" onClick={() => void review(i.id, "dismissed")}>
                  Bloqueio indevido
                </Button>
              </div>
            )}
          </article>
        ))
      )}
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useStaff } from "@/components/conecta/use-staff";
import { canOpen, staffRole, staffRoleLabel } from "@/lib/conecta/admin";

export const Route = createFileRoute("/admin/auditoria")({ component: AdminAudit });

const actionLabel: Record<string, string> = {
  "admin.access": "Entrou no painel administrativo",
  "account.active": "Reativou a conta",
  "account.suspended": "Suspendeu a conta",
  "account.banned": "Baniu a conta",
  "account.verified": "Verificou a conta",
  "account.unverified": "Removeu a verificação",
  "account.password_reset_sent": "Enviou redefinição de senha",
  "staff.role": "Alterou o cargo administrativo",
  "moderation.confirmed": "Confirmou ocorrência de moderação",
  "moderation.dismissed": "Marcou bloqueio como indevido",
};

function AdminAudit() {
  const staff = useStaff();
  const allowed = canOpen(staff.data?.role ?? null, "audit");
  const q = useQuery({
    queryKey: ["admin", "audit"],
    enabled: allowed,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_audit_log", { _limit: 300 });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
  if (!allowed) return <p className="admin-muted">Seu cargo não acessa a auditoria.</p>;
  return (
    <div className="grid gap-4">
      <h1 className="admin-title">Auditoria</h1>
      <p className="admin-muted">
        Toda ação administrativa fica registrada aqui e não pode ser apagada pelo painel.
      </p>
      <div className="admin-panel p-0 overflow-x-auto">
        {q.isLoading ? (
          <p className="admin-muted p-4">Carregando…</p>
        ) : q.error ? (
          <p className="admin-error p-4">{q.error.message}</p>
        ) : !q.data?.length ? (
          <p className="admin-muted p-4">Nenhuma ação registrada ainda.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Quando</th>
                <th>Quem</th>
                <th>Ação</th>
                <th>Conta afetada</th>
                <th>Detalhes</th>
              </tr>
            </thead>
            <tbody>
              {q.data.map((l) => {
                const d = (l.details ?? {}) as Record<string, unknown>;
                const role = staffRole(d["role"]);
                const detail =
                  typeof d["reason"] === "string" && d["reason"]
                    ? `Motivo: ${d["reason"]}`
                    : l.action === "staff.role"
                      ? role
                        ? staffRoleLabel[role]
                        : "Removido da equipe"
                      : "";
                return (
                  <tr key={l.id}>
                    <td>{new Date(l.created_at).toLocaleString("pt-BR")}</td>
                    <td>{l.actor_name || "—"}</td>
                    <td>{actionLabel[l.action] ?? l.action}</td>
                    <td>{l.target_name || "—"}</td>
                    <td>{detail}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

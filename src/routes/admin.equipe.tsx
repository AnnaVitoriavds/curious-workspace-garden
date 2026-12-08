import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useStaff } from "@/components/conecta/use-staff";
import {
  canManageStaff,
  canOpen,
  staffRole,
  staffRoleLabel,
  staffRoles,
  type StaffRole,
} from "@/lib/conecta/admin";

export const Route = createFileRoute("/admin/equipe")({ component: AdminTeam });

const assignable = staffRoles.filter(
  (r): r is Exclude<StaffRole, "super_admin"> => r !== "super_admin",
);

function AdminTeam() {
  const staff = useStaff();
  const role = staff.data?.role ?? null;
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState<string>("suporte");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const allowed = canOpen(role, "team");
  const q = useQuery({
    queryKey: ["admin", "staff"],
    enabled: allowed,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_list_staff");
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
  if (!allowed) return <p className="admin-muted">Seu cargo não acessa a equipe administrativa.</p>;
  const manage = canManageStaff(role);

  async function assign(userId: string, value: string, jobTitle: string) {
    const { error } = await supabase.rpc("admin_set_staff_role", {
      _user: userId,
      _role: value,
      _title: jobTitle,
    });
    if (error) {
      toast.error(error.message);
      return false;
    }
    void qc.invalidateQueries({ queryKey: ["admin"] });
    return true;
  }
  async function add() {
    const target = email.trim().toLowerCase();
    if (!target.includes("@")) {
      toast.error("Informe o e-mail da conta.");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("admin_list_users", { _search: target, _limit: 10 });
    const found = (data ?? []).find((u) => u.email.toLowerCase() === target);
    if (error || !found) {
      setBusy(false);
      {
        toast.error(
          "Nenhuma conta encontrada com esse e-mail. A pessoa precisa se cadastrar antes.",
        );
        return;
      }
    }
    const ok = await assign(found.id, newRole, title);
    setBusy(false);
    if (ok) {
      toast.success(`${found.name || target} agora faz parte da equipe.`);
      setEmail("");
      setTitle("");
    }
  }
  return (
    <div className="grid gap-4">
      <h1 className="admin-title">Equipe administrativa</h1>
      {manage ? (
        <section className="admin-panel">
          <h2>Adicionar pessoa à equipe</h2>
          <p className="admin-muted">
            A pessoa precisa ter uma conta na CONECTA IA. No primeiro acesso ao painel ela ativa a
            verificação em duas etapas.
          </p>
          <div className="admin-filters">
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail da conta"
              aria-label="E-mail"
            />
            <select value={newRole} onChange={(e) => setNewRole(e.target.value)} aria-label="Cargo">
              {assignable.map((r) => (
                <option key={r} value={r}>
                  {staffRoleLabel[r]}
                </option>
              ))}
            </select>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Função (opcional)"
              aria-label="Função"
              maxLength={120}
            />
            <Button disabled={busy} onClick={() => void add()}>
              {busy ? "Adicionando…" : "Adicionar"}
            </Button>
          </div>
        </section>
      ) : (
        <p className="admin-muted">Somente a Super Administradora altera cargos.</p>
      )}
      <div className="admin-panel p-0 overflow-x-auto">
        {q.isLoading ? (
          <p className="admin-muted p-4">Carregando…</p>
        ) : q.error ? (
          <p className="admin-error p-4">{q.error.message}</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Pessoa</th>
                <th>Cargo</th>
                <th>Função</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {(q.data ?? []).map((m) => {
                const r = staffRole(m.staff_role);
                return (
                  <tr key={m.user_id}>
                    <td>
                      <strong>{m.name || "Sem nome"}</strong>
                      <span>{m.email}</span>
                    </td>
                    <td>
                      {manage && r !== "super_admin" ? (
                        <select
                          value={m.staff_role}
                          aria-label={`Cargo de ${m.name}`}
                          onChange={(e) =>
                            void assign(m.user_id, e.target.value, m.job_title).then(
                              (ok) => ok && toast.success("Cargo atualizado."),
                            )
                          }
                        >
                          {assignable.map((x) => (
                            <option key={x} value={x}>
                              {staffRoleLabel[x]}
                            </option>
                          ))}
                        </select>
                      ) : r ? (
                        staffRoleLabel[r]
                      ) : (
                        m.staff_role
                      )}
                    </td>
                    <td>{m.job_title || "—"}</td>
                    <td>
                      {manage && r !== "super_admin" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            void assign(m.user_id, "", "").then(
                              (ok) => ok && toast.success("Removido da equipe."),
                            )
                          }
                        >
                          Remover
                        </Button>
                      )}
                    </td>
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

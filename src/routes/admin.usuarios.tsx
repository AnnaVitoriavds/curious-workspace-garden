import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { MoreHorizontal, Download, Search, BadgeCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useStaff } from "@/components/conecta/use-staff";
import { canOpen, staffRole, staffRoleLabel } from "@/lib/conecta/admin";
import { intentLabel } from "@/lib/conecta/avatar";

const pageSize = 25;
export const Route = createFileRoute("/admin/usuarios")({
  validateSearch: (s: Record<string, unknown>) => ({
    q: typeof s["q"] === "string" ? s["q"].slice(0, 100) : "",
    perfil: typeof s["perfil"] === "string" ? s["perfil"] : "",
    situacao: typeof s["situacao"] === "string" ? s["situacao"] : "",
    pagina: Math.max(0, Math.floor(Number(s["pagina"]) || 0)),
  }),
  component: AdminUsers,
});

const statusLabel: Record<string, string> = {
  active: "Ativa",
  suspended: "Suspensa",
  banned: "Banida",
};

function AdminUsers() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/admin/usuarios" });
  const staff = useStaff();
  const qc = useQueryClient();
  const [text, setText] = useState(search.q);
  const [pending, setPending] = useState<{
    id: string;
    name: string;
    status: "suspended" | "banned" | "active";
  } | null>(null);
  const [reason, setReason] = useState("");
  const allowed = canOpen(staff.data?.role ?? null, "users");
  const q = useQuery({
    queryKey: ["admin", "users", search],
    enabled: allowed,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_list_users", {
        _search: search.q,
        _intent: search.perfil,
        _status: search.situacao,
        _limit: pageSize,
        _offset: search.pagina * pageSize,
      });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
  if (!allowed) return <p className="admin-muted">Seu cargo não acessa a gestão de usuários.</p>;
  const rows = q.data ?? [];
  const total = Number(rows[0]?.total ?? 0);
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });

  async function setStatus() {
    if (!pending) return;
    const { error } = await supabase.rpc("admin_set_account_status", {
      _user: pending.id,
      _status: pending.status,
      _reason: reason,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(
      pending.status === "active" ? "Conta reativada." : "Situação da conta atualizada.",
    );
    setPending(null);
    setReason("");
    void refresh();
  }
  async function verify(id: string, verified: boolean) {
    const { error } = await supabase.rpc("admin_set_verification", {
      _user: id,
      _verified: verified,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(verified ? "Conta verificada." : "Verificação removida.");
    void refresh();
  }
  async function reset(id: string, email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });
    if (error) {
      toast.error("Não foi possível enviar o e-mail de redefinição.");
      return;
    }
    await supabase.rpc("admin_log_password_reset", { _user: id });
    toast.success("E-mail de redefinição de senha enviado.");
  }
  function exportCsv() {
    const head = [
      "nome",
      "email",
      "objetivo",
      "situacao",
      "verificada",
      "cadastro",
      "ultimo_acesso",
    ];
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = rows.map((r) =>
      [
        r.name,
        r.email,
        intentLabel(r.service_intent) ?? "",
        statusLabel[r.status] ?? r.status,
        r.verification === "verified" ? "sim" : "não",
        r.created_at,
        r.last_sign_in_at ?? "",
      ]
        .map((v) => esc(String(v ?? "")))
        .join(","),
    );
    const blob = new Blob([[head.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `usuarios-conecta-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  return (
    <div className="grid gap-4">
      <div className="admin-head-row">
        <h1 className="admin-title">Gestão de usuários</h1>
        <Button variant="outline" onClick={exportCsv} disabled={!rows.length}>
          <Download /> Exportar página (CSV)
        </Button>
      </div>
      <form
        className="admin-filters"
        onSubmit={(e) => {
          e.preventDefault();
          void navigate({ search: (p) => ({ ...p, q: text.trim(), pagina: 0 }) });
        }}
      >
        <label className="admin-search">
          <Search size={16} />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Nome, e-mail, área ou cidade"
            aria-label="Buscar usuários"
          />
        </label>
        <select
          value={search.perfil}
          aria-label="Tipo de perfil"
          onChange={(e) =>
            void navigate({ search: (p) => ({ ...p, perfil: e.target.value, pagina: 0 }) })
          }
        >
          <option value="">Todos os perfis</option>
          <option value="provide">Prestadores</option>
          <option value="hire">Contratantes</option>
          <option value="job">Candidatos</option>
          <option value="none">Sem objetivo</option>
        </select>
        <select
          value={search.situacao}
          aria-label="Situação da conta"
          onChange={(e) =>
            void navigate({ search: (p) => ({ ...p, situacao: e.target.value, pagina: 0 }) })
          }
        >
          <option value="">Todas as situações</option>
          <option value="active">Ativas</option>
          <option value="suspended">Suspensas</option>
          <option value="banned">Banidas</option>
        </select>
        <Button type="submit">Buscar</Button>
      </form>
      <div className="admin-panel p-0 overflow-x-auto">
        {q.isLoading ? (
          <p className="admin-muted p-4">Carregando…</p>
        ) : q.error ? (
          <p className="admin-error p-4">{q.error.message}</p>
        ) : !rows.length ? (
          <p className="admin-muted p-4">Nenhum usuário encontrado com esses filtros.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Pessoa</th>
                <th>Objetivo</th>
                <th>Situação</th>
                <th>Cadastro</th>
                <th>Último acesso</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const role = staffRole(r.staff_role);
                return (
                  <tr key={r.id}>
                    <td>
                      <strong className="flex items-center gap-1">
                        {r.name || "Sem nome"}
                        {r.verification === "verified" && (
                          <BadgeCheck
                            size={14}
                            className="text-emerald-400"
                            aria-label="Verificada"
                          />
                        )}
                      </strong>
                      <span>{r.email}</span>
                      {role && <em className="admin-chip">{staffRoleLabel[role]}</em>}
                    </td>
                    <td>{intentLabel(r.service_intent) ?? "—"}</td>
                    <td>
                      <span className={`admin-status is-${r.status}`}>
                        {statusLabel[r.status] ?? r.status}
                      </span>
                    </td>
                    <td>{new Date(r.created_at).toLocaleDateString("pt-BR")}</td>
                    <td>
                      {r.last_sign_in_at
                        ? new Date(r.last_sign_in_at).toLocaleDateString("pt-BR")
                        : "—"}
                    </td>
                    <td>
                      {role !== "super_admin" && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label={`Ações para ${r.name}`}>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => void verify(r.id, r.verification !== "verified")}
                            >
                              {r.verification === "verified"
                                ? "Remover verificação"
                                : "Marcar como verificada"}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => void reset(r.id, r.email)}>
                              Enviar redefinição de senha
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {r.status !== "active" && (
                              <DropdownMenuItem
                                onClick={() =>
                                  setPending({ id: r.id, name: r.name, status: "active" })
                                }
                              >
                                Reativar conta
                              </DropdownMenuItem>
                            )}
                            {r.status !== "suspended" && (
                              <DropdownMenuItem
                                onClick={() =>
                                  setPending({ id: r.id, name: r.name, status: "suspended" })
                                }
                              >
                                Suspender
                              </DropdownMenuItem>
                            )}
                            {r.status !== "banned" && (
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() =>
                                  setPending({ id: r.id, name: r.name, status: "banned" })
                                }
                              >
                                Banir
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {total > pageSize && (
        <div className="admin-pager">
          <Button
            variant="outline"
            disabled={search.pagina === 0}
            onClick={() => void navigate({ search: (p) => ({ ...p, pagina: p.pagina - 1 }) })}
          >
            Anterior
          </Button>
          <span>
            Página {search.pagina + 1} de {Math.ceil(total / pageSize)} · {total} usuários
          </span>
          <Button
            variant="outline"
            disabled={(search.pagina + 1) * pageSize >= total}
            onClick={() => void navigate({ search: (p) => ({ ...p, pagina: p.pagina + 1 }) })}
          >
            Próxima
          </Button>
        </div>
      )}
      <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent>
          <DialogTitle>
            {pending?.status === "active"
              ? "Reativar"
              : pending?.status === "banned"
                ? "Banir"
                : "Suspender"}{" "}
            {pending?.name || "conta"}
          </DialogTitle>
          <DialogDescription>
            {pending?.status === "active"
              ? "A pessoa volta a enviar mensagens, propostas e publicações."
              : "A pessoa não poderá enviar mensagens, propostas, conexões nem publicações. A ação fica registrada na auditoria."}
          </DialogDescription>
          <textarea
            className="admin-textarea"
            value={reason}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Motivo (obrigatório para suspender ou banir)"
            aria-label="Motivo"
          />
          <Button onClick={() => void setStatus()}>Confirmar</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

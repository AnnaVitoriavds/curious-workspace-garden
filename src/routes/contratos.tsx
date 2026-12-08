import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { FileSignature, Check, X, Clock, ArrowUpRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/conecta/session";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/conecta/meta";
import { money } from "@/lib/conecta/pricing";
import { dateTime } from "@/components/conecta/terms-body";
import {
  contractStatusLabel,
  needsMyAcceptance,
  type ContractStatus,
} from "@/lib/conecta/contracts";

export const Route = createFileRoute("/contratos")({
  validateSearch: z.object({ id: z.string().optional() }),
  head: () =>
    pageHead(
      "Contratos",
      "Contratos da CONECTA IA com escopo, prazo, valor do serviço e taxa congelados e aceite das duas partes.",
    ),
  component: Contracts,
});

function Contracts() {
  const { user, signIn } = useSession();
  const { id: focus } = Route.useSearch();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: ["contracts", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("contracts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      const list = rows ?? [];
      const people = [...new Set(list.flatMap((r) => [r.hirer_id, r.provider_id]))];
      const profiles = people.length
        ? await supabase.from("profiles").select("id,name").in("id", people)
        : { data: [] as { id: string; name: string }[] };
      return { rows: list, names: new Map((profiles.data ?? []).map((p) => [p.id, p.name])) };
    },
  });

  async function respond(id: string, action: "accept" | "cancel") {
    if (action === "cancel" && !window.confirm("Cancelar este contrato? Essa ação não pode ser desfeita.")) return;
    setBusy(id);
    const { data: status, error } = await supabase.rpc("respond_contract", { _contract: id, _action: action });
    setBusy(null);
    if (error) { toast.error(error.message || "Não foi possível atualizar o contrato."); return; }
    toast.success(
      action === "cancel"
        ? "Contrato cancelado."
        : status === "active"
          ? "Contrato ativo. As duas partes aceitaram."
          : "Aceite registrado. Falta a outra parte confirmar.",
    );
    void qc.invalidateQueries({ queryKey: ["contracts"] });
    void qc.invalidateQueries({ queryKey: ["proposals"] });
  }

  if (!user)
    return (
      <div className="market-empty">
        <span className="empty-symbol">
          <FileSignature size={34} />
        </span>
        <h2>Entre para ver seus contratos.</h2>
        <Button onClick={signIn}>Entrar</Button>
      </div>
    );

  const rows = data?.rows ?? [];
  const ordered = focus ? [...rows].sort((a, b) => Number(b.id === focus) - Number(a.id === focus)) : rows;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <ShieldCheck size={14} /> CONTRATAÇÃO PROTEGIDA
          </div>
          <h1>Contratos</h1>
          <p>Escopo, prazo, valor e taxa ficam congelados. O contrato vale quando as duas partes aceitam.</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/propostas">
            Ver propostas <ArrowUpRight />
          </Link>
        </Button>
      </div>
      {isLoading ? (
        <div className="grid gap-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : error ? (
        <div className="market-empty">
          <h2>Não foi possível carregar os contratos.</h2>
          <Button variant="outline" onClick={() => void qc.invalidateQueries({ queryKey: ["contracts"] })}>
            Tentar novamente
          </Button>
        </div>
      ) : !rows.length ? (
        <div className="market-empty">
          <span className="empty-symbol">
            <FileSignature size={34} />
          </span>
          <h2>Nenhum contrato ainda.</h2>
          <p>Quando uma proposta for aceita, quem contrata gera o contrato em Propostas.</p>
          <Button asChild variant="outline">
            <Link to="/propostas">Ir para propostas</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {ordered.map((c) => {
            const isHirer = c.hirer_id === user.id;
            const status = c.status as ContractStatus;
            const mine = needsMyAcceptance(c, user.id);
            return (
              <article
                key={c.id}
                className={`opportunity-card ${c.id === focus ? "ring-2 ring-primary" : ""}`}
                data-testid="contract-card"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate">{c.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      Contratante: <strong>{data?.names.get(c.hirer_id) ?? "Contratante"}</strong> · Profissional:{" "}
                      <strong>{data?.names.get(c.provider_id) ?? "Profissional"}</strong>
                    </p>
                  </div>
                  <span className="muted-chip shrink-0">{contractStatusLabel[status] ?? c.status}</span>
                </div>
                <p className="whitespace-pre-wrap text-sm">{c.scope}</p>
                <p className="text-sm">
                  <strong>Entregáveis:</strong> {c.deliverables}
                </p>
                <div className="opportunity-meta">
                  <span>
                    <Clock size={14} /> Prazo de {c.delivery_days} {c.delivery_days === 1 ? "dia" : "dias"}
                  </span>
                </div>
                <div className="rounded-xl border border-border p-3 text-sm grid gap-1">
                  <div className="flex justify-between gap-3">
                    <span>Valor do serviço (vai integral ao profissional)</span>
                    <span>{money(Number(c.service_amount))}</span>
                  </div>
                  {isHirer && (
                    <>
                      <div className="flex justify-between gap-3">
                        <span>Taxa de intermediação ({Number(c.fee_rate).toLocaleString("pt-BR")}%)</span>
                        <span>{money(Number(c.fee_amount))}</span>
                      </div>
                      <div className="flex justify-between gap-3 font-semibold">
                        <span>Total para você</span>
                        <span>{money(Number(c.hirer_total))}</span>
                      </div>
                    </>
                  )}
                </div>
                <ul className="text-sm grid gap-1">
                  <li>
                    Contratante: {c.hirer_accepted_at ? `aceitou em ${dateTime(c.hirer_accepted_at)}` : "aguardando aceite"}
                  </li>
                  <li>
                    Profissional:{" "}
                    {c.provider_accepted_at ? `aceitou em ${dateTime(c.provider_accepted_at)}` : "aguardando aceite"}
                  </li>
                  {c.cancelled_at && <li>Cancelado em {dateTime(c.cancelled_at)}</li>}
                </ul>
                <p className="form-note">
                  {isHirer
                    ? "Os valores foram congelados quando o contrato foi gerado e não mudam se as faixas de taxa forem alteradas. "
                    : "Você recebe o valor do serviço integral; a taxa é paga só por quem contrata. "}
                  O pagamento protegido ainda está em implantação: nenhuma cobrança é feita agora.
                </p>
                {status === "pending" && (
                  <div className="flex flex-wrap gap-2">
                    {mine && (
                      <Button className="flex-1" disabled={busy === c.id} onClick={() => void respond(c.id, "accept")}>
                        <Check /> Aceitar contrato
                      </Button>
                    )}
                    <Button variant="outline" disabled={busy === c.id} onClick={() => void respond(c.id, "cancel")}>
                      <X /> Cancelar
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

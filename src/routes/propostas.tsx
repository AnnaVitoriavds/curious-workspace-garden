import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FileSignature, Check, X, Undo2, Clock, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/conecta/session";
import { useFeeBrackets } from "@/components/conecta/use-fee-brackets";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/conecta/meta";
import { money } from "@/lib/conecta/pricing";
import {
  proposalBreakdown,
  proposalStatusLabel,
  type ProposalStatus,
} from "@/lib/conecta/proposals";

export const Route = createFileRoute("/propostas")({
  head: () =>
    pageHead(
      "Propostas",
      "Envie propostas gratuitas para projetos e acompanhe as propostas recebidas na CONECTA IA.",
    ),
  component: Proposals,
});

type Row = {
  id: string;
  opportunity_id: string;
  provider_id: string;
  hirer_id: string;
  amount: number;
  delivery_days: number;
  scope: string;
  deliverables: string;
  message: string;
  status: string;
  created_at: string;
};

function Proposals() {
  const { user, signIn } = useSession();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"received" | "sent">("received");
  const [busy, setBusy] = useState<string | null>(null);
  const { brackets } = useFeeBrackets();
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery({
    queryKey: ["proposals", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("proposals")
        .select(
          "id,opportunity_id,provider_id,hirer_id,amount,delivery_days,scope,deliverables,message,status,created_at",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      const list = (rows ?? []) as Row[];
      const opIds = [...new Set(list.map((r) => r.opportunity_id))];
      const people = [...new Set(list.flatMap((r) => [r.provider_id, r.hirer_id]))];
      const acceptedIds = list.filter((r) => r.status === "accepted").map((r) => r.id);
      const [ops, profiles, contracts] = await Promise.all([
        opIds.length
          ? supabase.from("opportunities").select("id,title").in("id", opIds)
          : Promise.resolve({ data: [] as { id: string; title: string }[] }),
        people.length
          ? supabase.from("profiles").select("id,name").in("id", people)
          : Promise.resolve({ data: [] as { id: string; name: string }[] }),
        acceptedIds.length
          ? supabase.from("contracts").select("id,proposal_id,status").in("proposal_id", acceptedIds)
          : Promise.resolve({ data: [] as { id: string; proposal_id: string; status: string }[] }),
      ]);
      return {
        rows: list,
        titles: new Map((ops.data ?? []).map((o) => [o.id, o.title])),
        names: new Map((profiles.data ?? []).map((p) => [p.id, p.name])),
        contracts: new Map((contracts.data ?? []).map((c) => [c.proposal_id, c])),
      };
    },
  });

  async function respond(id: string, action: "accept" | "decline" | "withdraw") {
    if (action !== "accept" && !window.confirm("Confirmar esta ação?")) return;
    setBusy(id);
    const { error } = await supabase.rpc("respond_proposal", { _proposal: id, _action: action });
    setBusy(null);
    if (error) toast.error(error.message || "Não foi possível atualizar a proposta.");
    else {
      toast.success(
        action === "accept"
          ? "Proposta aceita. Agora gere o contrato para as duas partes confirmarem."
          : action === "decline"
            ? "Proposta recusada."
            : "Proposta retirada.",
      );
      qc.invalidateQueries({ queryKey: ["proposals"] });
    }
  }

  async function makeContract(id: string) {
    setBusy(id);
    const { data: contractId, error } = await supabase.rpc("create_contract", { _proposal: id });
    setBusy(null);
    if (error) { toast.error(error.message || "Não foi possível gerar o contrato."); return; }
    toast.success("Contrato gerado. Revise e confirme o aceite.");
    void qc.invalidateQueries({ queryKey: ["proposals"] });
    void qc.invalidateQueries({ queryKey: ["contracts"] });
    void navigate({ to: "/contratos", search: { id: contractId } });
  }

  if (!user)
    return (
      <div className="market-empty">
        <span className="empty-symbol">
          <FileSignature size={34} />
        </span>
        <h2>Entre para ver suas propostas.</h2>
        <p>Enviar propostas é gratuito para profissionais.</p>
        <Button onClick={signIn}>Entrar</Button>
      </div>
    );

  const rows = (data?.rows ?? []).filter((r) =>
    tab === "received" ? r.hirer_id === user.id : r.provider_id === user.id,
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <FileSignature size={14} /> DA PROPOSTA À CONTRATAÇÃO
          </div>
          <h1>Propostas</h1>
          <p>Profissionais enviam propostas de graça. Quem contrata decide.</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/oportunidades">
            Ver projetos <ArrowUpRight />
          </Link>
        </Button>
      </div>
      <div className="market-toolbar">
        <div className="segmented">
          <Button
            variant="ghost"
            className={tab === "received" ? "selected" : ""}
            onClick={() => setTab("received")}
          >
            Recebidas
          </Button>
          <Button
            variant="ghost"
            className={tab === "sent" ? "selected" : ""}
            onClick={() => setTab("sent")}
          >
            Enviadas
          </Button>
        </div>
      </div>
      {isLoading ? (
        <div className="grid gap-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : error ? (
        <div className="market-empty">
          <h2>Não foi possível carregar as propostas.</h2>
          <Button
            variant="outline"
            onClick={() => qc.invalidateQueries({ queryKey: ["proposals"] })}
          >
            Tentar novamente
          </Button>
        </div>
      ) : !rows.length ? (
        <div className="market-empty">
          <span className="empty-symbol">
            <FileSignature size={34} />
          </span>
          <h2>
            {tab === "received" ? "Nenhuma proposta recebida ainda." : "Você ainda não enviou propostas."}
          </h2>
          <p>
            {tab === "received"
              ? "Publique um projeto freelancer ou serviço para receber propostas."
              : "Abra um projeto em Oportunidades e envie sua proposta gratuita."}
          </p>
          <Button asChild variant="outline">
            <Link to="/oportunidades">Ir para oportunidades</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {rows.map((r) => {
            const b = proposalBreakdown(Number(r.amount), brackets);
            const isHirer = r.hirer_id === user.id;
            const other = data?.names.get(isHirer ? r.provider_id : r.hirer_id) ?? "Profissional";
            const status = r.status as ProposalStatus;
            return (
              <article key={r.id} className="opportunity-card" data-testid="proposal-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate">{data?.titles.get(r.opportunity_id) ?? "Projeto"}</h3>
                    <p className="text-sm text-muted-foreground">
                      {isHirer ? "Proposta de " : "Enviada para "}
                      <strong>{other}</strong>
                    </p>
                  </div>
                  <span className="muted-chip">{proposalStatusLabel[status] ?? r.status}</span>
                </div>
                <p className="whitespace-pre-wrap text-sm">{r.scope}</p>
                <p className="text-sm">
                  <strong>Entregáveis:</strong> {r.deliverables}
                </p>
                {r.message && (
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{r.message}</p>
                )}
                <div className="opportunity-meta">
                  <span>
                    <Clock size={14} /> {r.delivery_days} {r.delivery_days === 1 ? "dia" : "dias"}
                  </span>
                  <strong>{money(b.providerReceives)}</strong>
                </div>
                {isHirer ? (
                  <div className="rounded-xl border border-border p-3 text-sm grid gap-1">
                    <div className="flex justify-between">
                      <span>Valor do serviço (vai integral ao profissional)</span>
                      <span>{money(b.providerReceives)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Taxa da plataforma ({b.feeRate}%)</span>
                      <span>{money(b.hirerFee)}</span>
                    </div>
                    <div className="flex justify-between font-semibold">
                      <span>Total para você</span>
                      <span>{money(b.hirerTotal)}</span>
                    </div>
                  </div>
                ) : (
                  <p className="form-note">
                    Você recebe {money(b.providerReceives)} integral. A taxa é paga só por quem
                    contrata.
                  </p>
                )}
                {status === "sent" && (
                  <div className="flex gap-2">
                    {isHirer ? (
                      <>
                        <Button
                          className="flex-1"
                          disabled={busy === r.id}
                          onClick={() => respond(r.id, "accept")}
                        >
                          <Check /> Aceitar proposta
                        </Button>
                        <Button
                          variant="outline"
                          disabled={busy === r.id}
                          onClick={() => respond(r.id, "decline")}
                        >
                          <X /> Recusar
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        disabled={busy === r.id}
                        onClick={() => respond(r.id, "withdraw")}
                      >
                        <Undo2 /> Retirar proposta
                      </Button>
                    )}
                  </div>
                )}
                {status === "accepted" && (() => {
                  const contract = data?.contracts.get(r.id);
                  if (contract)
                    return (
                      <Button asChild variant="outline">
                        <Link to="/contratos" search={{ id: contract.id }}>
                          <FileSignature /> Ver contrato
                        </Link>
                      </Button>
                    );
                  return isHirer ? (
                    <div className="grid gap-2">
                      <Button disabled={busy === r.id} onClick={() => void makeContract(r.id)}>
                        <FileSignature /> Gerar contrato
                      </Button>
                      <p className="form-note">
                        Os valores e a taxa ficam congelados no contrato. Nenhuma cobrança é feita agora.
                      </p>
                    </div>
                  ) : (
                    <p className="form-note">
                      Proposta aceita. Quem contrata vai gerar o contrato para vocês dois confirmarem.
                    </p>
                  );
                })()}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

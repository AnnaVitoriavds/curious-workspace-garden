import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSession } from "@/components/conecta/session";
import { useStaff } from "@/components/conecta/use-staff";
import { supabase } from "@/integrations/supabase/client";
import { canOpen, percent } from "@/lib/conecta/admin";
import { proposalBreakdown } from "@/lib/conecta/proposals";
import { useFeeBrackets } from "@/components/conecta/use-fee-brackets";

const periods = [7, 30, 90, 365] as const;
export const Route = createFileRoute("/admin/")({
  validateSearch: (s: Record<string, unknown>): { dias?: number } => {
    const n = Number(s["dias"]);
    return (periods as readonly number[]).includes(n) ? { dias: n } : {};
  },
  component: AdminOverview,
});

type Overview = {
  users: number;
  usersToday: number;
  usersPeriod: number;
  activeUsers: number;
  retentionBase: number;
  retained: number;
  providers: number;
  hirers: number;
  candidates: number;
  noIntent: number;
  companies: number;
  publicProfiles: number;
  opportunities: Record<string, number>;
  opportunitiesPeriod: number;
  proposals: Record<string, number>;
  proposalsPeriod: number;
  acceptedAmounts: number[];
  matches: number;
  activeMatches: number;
  matchesPeriod: number;
  messagesPeriod: number;
  superMatchesPeriod: number;
  aiRequestsPeriod: number;
  aiCreditsPeriod: number;
  openIncidents: number;
  incidentsPeriod: number;
  restrictedAccounts: number;
  states: { state: string; count: number }[];
  series: {
    day: string;
    users: number;
    opportunities: number;
    proposals: number;
    matches: number;
  }[];
};

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (v: number) => v.toLocaleString("pt-BR");

function AdminOverview() {
  const dias = Route.useSearch().dias ?? 30;
  const { user } = useSession();
  const staff = useStaff();
  const role = staff.data?.role ?? null;
  const { brackets } = useFeeBrackets();
  const q = useQuery({
    queryKey: ["admin", "overview", dias],
    enabled: canOpen(role, "overview"),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_overview", { _days: dias });
      if (error) throw new Error(error.message);
      return data as unknown as Overview;
    },
  });
  const fullName =
    typeof user?.user_metadata["full_name"] === "string" ? user.user_metadata["full_name"] : "";
  const first = fullName.split(" ").slice(0, 2).join(" ");
  if (!canOpen(role, "overview"))
    return (
      <div className="admin-panel">
        <h1 className="admin-title">Olá{first ? `, ${first}` : ""}.</h1>
        <p>Use o menu para acessar as áreas do seu cargo.</p>
      </div>
    );
  const o = q.data;
  const accepted = (o?.acceptedAmounts ?? []).map(Number);
  const volume = accepted.reduce((a, b) => a + b, 0);
  const fees = accepted.reduce((a, b) => a + proposalBreakdown(b, brackets).hirerFee, 0);
  const sentTotal = Object.values(o?.proposals ?? {}).reduce((a, b) => a + b, 0);
  return (
    <div className="grid gap-6">
      <section className="admin-hero">
        <div>
          <h1>
            {role === "super_admin" ? `Bem-vinda, ${first || "Anna Vitória"}.` : `Olá, ${first}.`}
          </h1>
          <p>
            Central de comando Conecta IA — acompanhe, administre e transforme o futuro das
            oportunidades profissionais.
          </p>
        </div>
        <div className="admin-periods" role="group" aria-label="Período">
          {periods.map((p) => (
            <Link key={p} to="/admin" search={{ dias: p }} className={p === dias ? "active" : ""}>
              {p === 365 ? "1 ano" : `${p} dias`}
            </Link>
          ))}
        </div>
      </section>
      {q.isLoading ? (
        <p className="admin-muted">Carregando indicadores reais…</p>
      ) : q.error ? (
        <p className="admin-error">{q.error.message}</p>
      ) : o ? (
        <>
          <KpiGroup title="Pessoas">
            <Kpi label="Usuários cadastrados" value={num(o.users)} />
            <Kpi label="Novos hoje" value={num(o.usersToday)} />
            <Kpi label={`Novos em ${dias} dias`} value={num(o.usersPeriod)} />
            <Kpi label={`Ativos em ${dias} dias`} value={num(o.activeUsers)} />
            <Kpi
              label="Retenção"
              value={percent(o.retained, o.retentionBase) ?? "Sem dados suficientes"}
              hint={
                o.retentionBase
                  ? `${o.retained} de ${o.retentionBase} contas antigas voltaram`
                  : "Ainda não há contas anteriores ao período"
              }
            />
          </KpiGroup>
          <KpiGroup title="Perfis">
            <Kpi label="Prestadores e freelancers" value={num(o.providers)} />
            <Kpi label="Contratantes" value={num(o.hirers)} />
            <Kpi label="Candidatos a emprego" value={num(o.candidates)} />
            <Kpi label="Empresas (PJ)" value={num(o.companies)} />
            <Kpi label="Perfis públicos" value={num(o.publicProfiles)} />
          </KpiGroup>
          <KpiGroup title="Mercado">
            <Kpi
              label="Projetos freelancer publicados"
              value={num(o.opportunities["freelancer"] ?? 0)}
            />
            <Kpi label="Serviços publicados" value={num(o.opportunities["servicos"] ?? 0)} />
            <Kpi label="Vagas disponíveis" value={num(o.opportunities["empregos"] ?? 0)} />
            <Kpi
              label="Propostas enviadas"
              value={num(sentTotal)}
              hint={`${num(o.proposalsPeriod)} no período`}
            />
            <Kpi
              label="Taxa de aceite"
              value={percent(o.proposals["accepted"] ?? 0, sentTotal) ?? "Sem dados suficientes"}
            />
            <Kpi
              label="Matches realizados"
              value={num(o.matches)}
              hint={`${num(o.activeMatches)} conexões ativas`}
            />
          </KpiGroup>
          <KpiGroup title="Financeiro">
            <Kpi
              label="Valor de propostas aceitas"
              value={brl(volume)}
              hint="Negociado, ainda não pago"
            />
            <Kpi
              label="Taxas previstas de contratantes"
              value={brl(fees)}
              hint="Pelas faixas de taxa atuais (contratos usam a taxa congelada)"
            />
            <Kpi
              label="Receita recebida"
              value="Aguardando pagamentos"
              hint="Mercado Pago ainda não conectado"
              muted
            />
          </KpiGroup>
          <KpiGroup title="Uso e segurança">
            <Kpi label="Mensagens no período" value={num(o.messagesPeriod)} />
            <Kpi label="Super Matches no período" value={num(o.superMatchesPeriod)} />
            <Kpi
              label="Solicitações à IA"
              value={num(o.aiRequestsPeriod)}
              hint={`${Number(o.aiCreditsPeriod).toLocaleString("pt-BR")} créditos estimados`}
            />
            <Kpi
              label="Ocorrências pendentes"
              value={num(o.openIncidents)}
              hint={`${num(o.incidentsPeriod)} bloqueios no período`}
            />
            <Kpi label="Contas suspensas ou banidas" value={num(o.restrictedAccounts)} />
          </KpiGroup>
          <section className="admin-panel">
            <h2>Crescimento por dia</h2>
            <div className="admin-chart">
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart
                  data={o.series.map((d) => ({
                    ...d,
                    label: d.day.slice(8, 10) + "/" + d.day.slice(5, 7),
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" fontSize={11} stroke="var(--muted-foreground)" />
                  <YAxis
                    allowDecimals={false}
                    fontSize={11}
                    stroke="var(--muted-foreground)"
                    width={30}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 10,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="users"
                    name="Cadastros"
                    stroke="#3ee0a8"
                    fill="#3ee0a8"
                    fillOpacity={0.18}
                  />
                  <Area
                    type="monotone"
                    dataKey="proposals"
                    name="Propostas"
                    stroke="#d8b98a"
                    fill="#d8b98a"
                    fillOpacity={0.15}
                  />
                  <Area
                    type="monotone"
                    dataKey="matches"
                    name="Matches"
                    stroke="#a9c8b8"
                    fill="#a9c8b8"
                    fillOpacity={0.12}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
          <div className="admin-two">
            <section className="admin-panel">
              <h2>Distribuição por estado</h2>
              {o.states.length ? (
                <ul className="admin-bars">
                  {o.states.map((s) => (
                    <li key={s.state}>
                      <span>{s.state}</span>
                      <div>
                        <i style={{ width: `${(s.count / o.states[0]!.count) * 100}%` }} />
                      </div>
                      <b>{s.count}</b>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="admin-muted">Ainda não há estados informados nos cadastros.</p>
              )}
              <p className="admin-muted text-xs">
                Somente totais agregados por estado, nunca endereços.
              </p>
            </section>
            <section className="admin-panel">
              <h2>Ainda sem dados</h2>
              <p className="admin-muted">
                Contratos, pagamentos, reembolsos, cursos e certificados aparecem aqui quando esses
                módulos estiverem funcionando. Nenhum número é estimado sem dados reais.
              </p>
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}

function KpiGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="admin-group-title">{title}</h2>
      <div className="admin-kpis">{children}</div>
    </section>
  );
}
function Kpi({
  label,
  value,
  hint,
  muted,
}: {
  label: string;
  value: string;
  hint?: string;
  muted?: boolean;
}) {
  return (
    <div className={`admin-kpi ${muted ? "is-muted" : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}

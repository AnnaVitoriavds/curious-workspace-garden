import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import {
  Users,
  Bookmark,
  Heart,
  ArrowRight,
  UserRound,
  MessageCircle,
  Star,
  Archive,
  ArchiveRestore,
  HeartHandshake,
  Check,
  Info,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/conecta/session";
import { useConnections, connectionKey } from "@/components/conecta/use-connections";
import {
  performConnection,
  setMatchState,
  configureMatches,
} from "@/lib/conecta/connections.functions";
import {
  modeLabel,
  modeSchema,
  remainingSuperMatches,
  type ConnectionMode,
} from "@/lib/conecta/connections";
import { MatchCelebration } from "@/components/conecta/match-celebration";
import { PersonAvatar } from "@/components/conecta/person-avatar";
import { pageHead } from "@/lib/conecta/meta";
import { toast } from "sonner";
export const Route = createFileRoute("/conexoes")({
  head: () =>
    pageHead(
      "Minhas conexões",
      "Acompanhe interesses, Super Matches e matches bilaterais reais com acesso privado às suas conversas.",
    ),
  validateSearch: z.object({
    tab: z
      .enum(["matches", "incoming", "interest", "saved", "super", "history", "archived"])
      .optional(),
  }),
  component: Connections,
});
function Connections() {
  const { user, signIn } = useSession();
  const query = useConnections();
  const { data } = query;
  const search = Route.useSearch();
  const [tab, setTab] = useState<string>(search.tab ?? "matches");
  const [mode, setMode] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [limit, setLimit] = useState(10);
  const [match, setMatch] = useState<{
    id: string;
    name: string;
    ownName: string;
    mode: string;
    avatarPath?: string | null;
    ownAvatarPath?: string | null;
  } | null>(null);
  const qc = useQueryClient();
  const connect = useServerFn(performConnection);
  const state = useServerFn(setMatchState);
  const configure = useServerFn(configureMatches);
  const actions = (data?.actions ?? [])
    .filter((a) => mode === "all" || a.mode === mode)
    .filter((a) =>
      tab === "incoming"
        ? a.target_id === user?.id && ["interest", "super"].includes(a.action)
        : a.actor_id === user?.id &&
          (tab === "super"
            ? a.action === "super"
            : tab === "history"
              ? a.action === "pass"
              : a.action === tab),
    );
  const matches = (data?.matches ?? []).filter(
    (m) =>
      (mode === "all" || m.mode === mode) &&
      Boolean(data?.members.find((p) => p.match_id === m.id)?.archived) === (tab === "archived"),
  );
  async function reciprocate(a: NonNullable<typeof data>["actions"][number]) {
    setBusy(a.id);
    try {
      const result = await connect({
        data: {
          targetId: a.actor_id,
          mode: modeSchema.parse(a.mode),
          action: "interest",
          ...(a.opportunity_id ? { opportunityId: a.opportunity_id } : {}),
        },
      });
      qc.invalidateQueries({ queryKey: connectionKey(user?.id) });
      if (result.matchId)
        setMatch({
          id: result.matchId,
          name: data?.people.find((p) => p.id === a.actor_id)?.name ?? "Sua conexão",
          avatarPath: data?.people.find((p) => p.id === a.actor_id)?.avatar_path ?? null,
          ownName: data?.profile?.name ?? "Você",
          ownAvatarPath: data?.profile?.avatar_path ?? null,
          mode: a.mode,
        });
      else toast.success("Interesse retribuído.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível retribuir o interesse.");
    } finally {
      setBusy(null);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Users size={15} /> SUA REDE, MAIS PERTO
          </div>
          <h1>Minhas conexões</h1>
          <p>Conexões com contexto. Conversas com propósito.</p>
        </div>
        <Button asChild>
          <Link to="/match">
            Explorar profissionais <ArrowRight />
          </Link>
        </Button>
      </div>
      {!user ? (
        <div className="auth-empty">
          <span className="tool-icon pink">
            <Users />
          </span>
          <h2>Boas conexões começam com você.</h2>
          <p>Entre para acompanhar seus interesses e perfis salvos.</p>
          <Button onClick={signIn}>Entrar na minha conta</Button>
        </div>
      ) : (
        <>
          <div className="connections-overview">
            <div>
              <span className="tool-icon lavender">
                <HeartHandshake />
              </span>
              <div>
                <strong>{data?.matches.filter((m) => m.status === "active").length ?? 0}</strong>
                <p>Matches profissionais</p>
              </div>
            </div>
            <div>
              <span className="tool-icon pink">
                <Heart />
              </span>
              <div>
                <strong>
                  {data?.actions.filter(
                    (a) => a.target_id === user.id && ["interest", "super"].includes(a.action),
                  ).length ?? 0}
                </strong>
                <p>Interesses recebidos</p>
              </div>
            </div>
            <div>
              <span className="tool-icon blue">
                <Star />
              </span>
              <div>
                <strong>
                  {remainingSuperMatches(data?.superUsed ?? 0, data?.superLimit ?? 10)}
                </strong>
                <p>Super Matches disponíveis hoje</p>
              </div>
            </div>
          </div>
          <div className="connection-controls">
            <div className="segmented connections-tabs">
              {[
                { key: "matches", label: "Matches" },
                { key: "incoming", label: "Interesse em mim" },
                { key: "interest", label: "Meus interesses" },
                { key: "saved", label: "Salvos" },
                { key: "super", label: "Super Matches" },
                { key: "history", label: "Histórico" },
                { key: "archived", label: "Arquivadas" },
              ].map((t) => (
                <Button
                  key={t.key}
                  variant="ghost"
                  className={tab === t.key ? "selected" : ""}
                  onClick={() => setTab(t.key)}
                >
                  {t.label}
                </Button>
              ))}
            </div>
            <select
              className="field connection-mode"
              aria-label="Filtrar modalidade de conexão"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              <option value="all">Todas as modalidades</option>
              {modeSchema.options.map((m) => (
                <option value={m} key={m}>
                  {modeLabel[m]}
                </option>
              ))}
            </select>
          </div>
          {query.error ? (
            <div className="simple-empty">
              <p>Não foi possível carregar suas conexões.</p>
              <Button variant="outline" onClick={() => query.refetch()}>
                Tentar novamente
              </Button>
            </div>
          ) : query.isLoading ? (
            <p>Carregando conexões…</p>
          ) : tab === "matches" || tab === "archived" ? (
            matches.length ? (
              <div className="connection-grid">
                {matches.map((m) => {
                  const person = data?.people.find(
                    (p) => p.id === (m.user_a === user.id ? m.user_b : m.user_a),
                  );
                  const context = data?.contexts.find((o) => o.id === m.opportunity_id);
                  return (
                    <article className="connection-card" key={m.id}>
                      <div className="flex items-center gap-3">
                        <PersonAvatar name={person?.name} path={person?.avatar_path} fallback={<UserRound />} />
                        <div>
                          <h3>{person?.name ?? "Perfil não público"}</h3>
                          <p>{person?.title ?? "Informações protegidas"}</p>
                        </div>
                        <span className="connection-status">
                          <Check size={12} />
                          {m.status === "active" ? "Match" : "Encerrada"}
                        </span>
                      </div>
                      <div className="connection-context">
                        <span className="muted-chip">{modeLabel[m.mode as ConnectionMode]}</span>
                        <p>{context?.title ?? "Conexão de networking"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button asChild variant="outline" className="flex-1">
                          <Link to="/conversas" search={{ match: m.id }}>
                            <MessageCircle />
                            {m.status === "active" ? "Conversar" : "Ver histórico"}
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title={tab === "archived" ? "Restaurar" : "Arquivar"}
                          aria-label={tab === "archived" ? "Restaurar conexão" : "Arquivar conexão"}
                          onClick={async () => {
                            try {
                              await state({
                                data: { matchId: m.id, archived: tab !== "archived" },
                              });
                              qc.invalidateQueries({ queryKey: connectionKey(user.id) });
                            } catch {
                              toast.error("Não foi possível arquivar.");
                            }
                          }}
                        >
                          {tab === "archived" ? <ArchiveRestore /> : <Archive />}
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <Empty tab={tab} />
            )
          ) : actions.length ? (
            <div className="history-table">
              {actions.map((a) => {
                const p = data?.people.find(
                  (p) => p.id === (tab === "incoming" ? a.actor_id : a.target_id),
                );
                const context = data?.contexts.find((o) => o.id === a.opportunity_id);
                const alreadyMatched = data?.matches.some(
                  (m) =>
                    m.scope === a.scope &&
                    [m.user_a, m.user_b].includes(a.actor_id) &&
                    [m.user_a, m.user_b].includes(a.target_id),
                );
                return (
                  <div key={a.id} className="history-row connection-action-row">
                    <PersonAvatar name={p?.name} path={p?.avatar_path} fallback={<UserRound size={19} />} />
                    <div>
                      <strong>{p?.name ?? "Perfil não público ou indisponível"}</strong>
                      <p>
                        {p?.title ?? "Informações protegidas"} ·{" "}
                        {modeLabel[a.mode as ConnectionMode]}
                      </p>
                      <p>
                        {context?.title ??
                          (a.mode === "networking" ? "Networking" : "Oportunidade não pública")}
                      </p>
                    </div>
                    {a.action === "super" && (
                      <span className="super-label">
                        <Star size={13} />
                        Super Match
                      </span>
                    )}
                    {tab === "incoming" && !alreadyMatched && (
                      <Button size="sm" disabled={busy === a.id} onClick={() => reciprocate(a)}>
                        <Heart />
                        {a.mode === "empregos" ? "Tenho interesse na vaga" : "Retribuir interesse"}
                      </Button>
                    )}
                    {alreadyMatched && (
                      <span className="muted-chip">
                        <Check size={13} />
                        Match realizado
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <Empty tab={tab} />
          )}
        </>
      )}
      {!!user && !!data?.legacy.length && (
        <details className="legacy-connections">
          <summary>Conexões anteriores preservadas ({data.legacy.length})</summary>
          <p className="form-note">
            Registradas antes dos matches por oportunidade. Não geram matches ou conversas
            automaticamente.
          </p>
          {data.legacy
            .filter((a) => a.user_id === user.id)
            .map((a) => (
              <div key={a.id} className="history-row">
                <span className="avatar">
                  <Bookmark size={16} />
                </span>
                <div>
                  <strong>
                    {data.people.find((p) => p.id === a.target_id)?.name ?? "Perfil indisponível"}
                  </strong>
                  <p>
                    {a.action === "saved"
                      ? "Perfil salvo"
                      : a.action === "pass"
                        ? "Perfil dispensado"
                        : "Interesse anterior"}{" "}
                    · {a.mode}
                  </p>
                </div>
              </div>
            ))}
        </details>
      )}
      {data?.isAdmin && (
        <div className="admin-match-settings">
          <Settings size={18} />
          <div>
            <h3>Limite diário gratuito</h3>
            <p>Atual: {data.superLimit} Super Matches por pessoa. Sem efeito na compatibilidade.</p>
          </div>
          <input
            type="number"
            min="0"
            max="100"
            className="field"
            aria-label="Novo limite de Super Matches"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
          />
          <Button
            variant="outline"
            onClick={async () => {
              try {
                await configure({ data: { limit } });
                qc.invalidateQueries({ queryKey: connectionKey(user?.id) });
                toast.success("Limite atualizado.");
              } catch {
                toast.error("Não foi possível atualizar o limite.");
              }
            }}
          >
            Salvar limite
          </Button>
        </div>
      )}
      <div className="ai-disclosure">
        <Info size={16} />
        <p>
          O match requer interesse mútuo na mesma modalidade e oportunidade. Nenhuma contratação é
          automática.
        </p>
      </div>
      <MatchCelebration match={match} onClose={() => setMatch(null)} />
    </>
  );
}
function Empty({ tab }: { tab: string }) {
  return (
    <div className="market-empty">
      <span className="empty-symbol">
        {tab === "saved" ? (
          <Bookmark size={32} />
        ) : tab === "super" ? (
          <Star size={32} />
        ) : (
          <HeartHandshake size={32} />
        )}
      </span>
      <h2>
        {tab === "matches"
          ? "Um interesse mútuo. Uma nova conexão."
          : "Sua rede está só começando."}
      </h2>
      <p>
        {tab === "incoming"
          ? "Quando alguém demonstrar interesse, você verá por aqui."
          : tab === "matches"
            ? "Quando as duas pessoas demonstram interesse, o match aparece aqui e a conversa é aberta."
            : tab === "archived"
              ? "Nenhuma conexão arquivada. Seu histórico é preservado."
              : "Explore profissionais e guarde as conexões que fazem sentido para você."}
      </p>
      <Button asChild variant="outline">
        <Link to="/match">
          Conhecer profissionais <ArrowRight />
        </Link>
      </Button>
    </div>
  );
}

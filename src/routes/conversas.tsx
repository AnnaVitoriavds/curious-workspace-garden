import { createFileRoute, Link } from "@tanstack/react-router";
import { PersonAvatar } from "@/components/conecta/person-avatar";
import { intentLabel } from "@/lib/conecta/avatar";
import { z } from "zod";
import { useState, useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import {
  MessageCircle,
  Send,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  MoreHorizontal,
  XCircle,
  Check,
  CheckCheck,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSession } from "@/components/conecta/session";
import { useConnections, connectionKey } from "@/components/conecta/use-connections";
import {
  loadChat,
  sendMessage,
  setMatchState,
  closeMatch,
} from "@/lib/conecta/connections.functions";
import { messageSchema, modeLabel, type ConnectionMode } from "@/lib/conecta/connections";
import { pageHead } from "@/lib/conecta/meta";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  isProtectedMode,
  moderationReasonLabel,
  protectedNegotiationMessage,
  warningLevelLabel,
} from "@/lib/conecta/admin";
export const Route = createFileRoute("/conversas")({
  head: () =>
    pageHead(
      "Conversas",
      "Converse em privado com seus matches profissionais. Mensagens enviadas somente por você e acesso restrito aos participantes.",
    ),
  validateSearch: z.object({ match: z.string().uuid().optional() }),
  component: Conversations,
});
function Conversations() {
  const { user, loading, signIn } = useSession();
  const { data, error, isLoading } = useConnections();
  const { match } = Route.useSearch();
  const [archived, setArchived] = useState(false);
  const [active, setActive] = useState<string | undefined>(match);
  useEffect(() => {
    setActive(match);
  }, [match, user?.id]);
  const visible = (data?.matches ?? []).filter(
    (m) => Boolean(data?.members.find((p) => p.match_id === m.id)?.archived) === archived,
  );
  const selected = data?.matches.find((m) => m.id === active);
  function otherPerson(m: { user_a: string; user_b: string }) {
    return data?.people.find((p) => p.id === (m.user_a === user?.id ? m.user_b : m.user_a));
  }
  function otherName(m: { user_a: string; user_b: string }) {
    return (
      data?.people.find((p) => p.id === (m.user_a === user?.id ? m.user_b : m.user_a))?.name ??
      "Sua conexão"
    );
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <MessageCircle size={15} /> CONVERSAS QUE ABREM CAMINHOS
          </div>
          <h1>Conversas</h1>
          <p>Troque ideias, alinhe expectativas e dê o próximo passo.</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/conexoes">
            Minhas conexões <ArrowRight />
          </Link>
        </Button>
      </div>
      {!user && !loading ? (
        <div className="auth-empty">
          <span className="tool-icon blue">
            <MessageCircle />
          </span>
          <h2>Suas conversas são privadas.</h2>
          <p>Entre para falar com suas conexões profissionais.</p>
          <Button onClick={signIn}>Entrar na minha conta</Button>
        </div>
      ) : error ? (
        <div className="simple-empty">
          <p>Não foi possível carregar as conversas.</p>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Tentar novamente
          </Button>
        </div>
      ) : isLoading || loading ? (
        <p className="text-muted-foreground text-sm">Carregando suas conversas…</p>
      ) : (
        <section className={`chat-layout ${active ? "thread-open" : ""}`}>
          <aside className="chat-sidebar">
            <div className="chat-sidebar-heading">
              <h2>
                Seus matches <span>{data?.matches.length ?? 0}</span>
              </h2>
              <Button
                variant="ghost"
                size="icon"
                title={archived ? "Mostrar conversas ativas" : "Mostrar arquivadas"}
                aria-label={archived ? "Mostrar conversas ativas" : "Mostrar arquivadas"}
                onClick={() => setArchived((v) => !v)}
              >
                {archived ? <ArchiveRestore /> : <Archive />}
              </Button>
            </div>
            <span className="chat-list-caption">
              {archived ? "CONVERSAS ARQUIVADAS" : "CONEXÕES PROFISSIONAIS"}
            </span>
            <div className="chat-thread-list">
              {visible.length ? (
                visible.map((m) => {
                  const name = otherName(m);
                  const person = otherPerson(m);
                  const unread = (data?.notifications ?? []).some(
                    (n) => n.match_id === m.id && n.kind === "message" && !n.read_at,
                  );
                  return (
                    <Button
                      variant="ghost"
                      className={`chat-thread ${active === m.id ? "selected" : ""}`}
                      key={m.id}
                      onClick={() => setActive(m.id)}
                    >
                      <PersonAvatar name={name} path={person?.avatar_path} />
                      <span className="chat-thread-copy">
                        <strong>{name}</strong>
                        {intentLabel(person?.service_intent) && (
                          <em className="text-xs not-italic text-primary">
                            {intentLabel(person?.service_intent)}
                          </em>
                        )}
                        <span>
                          {data?.contexts.find((o) => o.id === m.opportunity_id)?.title ??
                            modeLabel[m.mode as ConnectionMode]}
                        </span>
                        <small>
                          {m.status === "closed"
                            ? "Conexão encerrada"
                            : modeLabel[m.mode as ConnectionMode]}
                        </small>
                      </span>
                      {unread && <span className="notification-dot inline-dot" />}
                    </Button>
                  );
                })
              ) : (
                <div className="chat-list-empty">
                  <MessageCircle />
                  <p>
                    {archived
                      ? "Nenhuma conversa arquivada."
                      : "Quando o interesse for mútuo, sua conversa aparece aqui."}
                  </p>
                </div>
              )}
            </div>
            <div className="chat-privacy">
              <ShieldCheck size={15} />
              <span>Apenas os dois participantes têm acesso às mensagens.</span>
            </div>
          </aside>
          {selected && user ? (
            <ChatThread
              key={`${selected.id}-${user.id}`}
              matchId={selected.id}
              name={otherName(selected)}
              avatarPath={otherPerson(selected)?.avatar_path ?? null}
              role={intentLabel(otherPerson(selected)?.service_intent)}
              contextTitle={
                data?.contexts.find((o) => o.id === selected.opportunity_id)?.title ??
                modeLabel[selected.mode as ConnectionMode]
              }
              onBack={() => setActive(undefined)}
            />
          ) : (
            <div className="chat-welcome">
              <div className="chat-welcome-art">
                <MessageCircle size={46} />
                <span>
                  <HeartSymbol />
                </span>
              </div>
              <h2>
                Boas conexões merecem
                <br />
                uma boa conversa.
              </h2>
              <p>
                {active
                  ? "Esta conversa não está disponível para sua conta."
                  : "Escolha um match para conhecer melhor a pessoa do outro lado."}
              </p>
              <Button asChild variant="outline">
                <Link to="/match">
                  Encontrar minha próxima conexão <ArrowRight />
                </Link>
              </Button>
              <span className="chat-welcome-note">
                <ShieldCheck size={14} /> Um match não representa contratação.
              </span>
            </div>
          )}
        </section>
      )}
    </>
  );
}
function HeartSymbol() {
  return <span>✦</span>;
}
function ChatThread({
  matchId,
  name,
  avatarPath,
  role,
  contextTitle,
  onBack,
}: {
  matchId: string;
  name: string;
  avatarPath: string | null;
  role: string | null;
  contextTitle: string;
  onBack: () => void;
}) {
  const { user } = useSession();
  const qc = useQueryClient();
  const load = useServerFn(loadChat);
  const send = useServerFn(sendMessage);
  const state = useServerFn(setMatchState);
  const close = useServerFn(closeMatch);
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState<{
    reason: string;
    level: string;
    incidentId: string;
  } | null>(null);
  const [appeal, setAppeal] = useState("");
  const [appealing, setAppealing] = useState(false);
  const [connected, setConnected] = useState(true);
  const pendingKey = useRef<string | undefined>(undefined);
  const bottom = useRef<HTMLDivElement>(null);
  const lastRead = useRef(0);
  const query = useInfiniteQuery({
    queryKey: ["chat", user?.id, matchId],
    enabled: !!user,
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam }) =>
      load({ data: { matchId, ...(pageParam ? { before: pageParam } : {}) } }),
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.messages[0]?.seq : undefined),
  });
  const latest = query.data?.pages[0];
  const messages =
    query.data?.pages
      .slice()
      .reverse()
      .flatMap((p) => p.messages) ?? [];
  const unique = [...new Map(messages.map((m) => [m.id, m])).values()].sort(
    (a, b) => a.seq - b.seq,
  );
  const last = unique.at(-1)?.seq ?? 0;
  const reader = latest?.members.find((m) => m.user_id !== user?.id)?.last_read_seq ?? 0;
  const own = latest?.members.find((m) => m.user_id === user?.id);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let initial = true;
    const channel = supabase
      .channel(`thread-${matchId}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "connection_messages",
          filter: `match_id=eq.${matchId}`,
        },
        () => {
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => {
            qc.invalidateQueries({ queryKey: ["chat", user?.id, matchId] });
          }, 120);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "professional_matches",
          filter: `id=eq.${matchId}`,
        },
        () => qc.invalidateQueries({ queryKey: ["chat", user?.id, matchId] }),
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setConnected(true);
          if (!initial) qc.invalidateQueries({ queryKey: ["chat", user?.id, matchId] });
          initial = false;
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED")
          setConnected(false);
      });
    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [matchId, user?.id, qc]);
  useEffect(() => {
    if (!last || last <= lastRead.current) return;
    bottom.current?.scrollIntoView({ block: "nearest" });
    lastRead.current = last;
    state({ data: { matchId, readSeq: last } })
      .then(() => qc.invalidateQueries({ queryKey: connectionKey(user?.id) }))
      .catch(() => {
        lastRead.current = 0;
      });
  }, [last, matchId, state, qc, user?.id]);
  async function submit() {
    if (!user || busy) return;
    const key = pendingKey.current ?? crypto.randomUUID();
    const parsed = messageSchema.safeParse({ matchId, content, clientKey: key });
    if (!parsed.success) {
      toast.error("Escreva uma mensagem de até 4.000 caracteres.");
      return;
    }
    pendingKey.current = key;
    setBusy(true);
    try {
      const result = await send({ data: parsed.data });
      if (result.blocked) {
        setBlocked({ reason: result.reason, level: result.level, incidentId: result.incidentId });
        setAppeal("");
        return;
      }
      setBlocked(null);
      setContent("");
      pendingKey.current = undefined;
      await query.refetch();
      qc.invalidateQueries({ queryKey: connectionKey(user.id) });
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Sua mensagem não foi enviada. O texto foi preservado.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function sendAppeal() {
    if (!blocked || appealing) return;
    const text = appeal.trim();
    if (text.length < 10) {
      toast.error("Explique em pelo menos 10 caracteres por que o bloqueio está incorreto.");
      return;
    }
    setAppealing(true);
    const { error } = await supabase.rpc("appeal_moderation_incident", {
      _incident: blocked.incidentId,
      _text: text,
    });
    setAppealing(false);
    if (error) {
      toast.error(error.message || "Não foi possível enviar a contestação.");
      return;
    }
    toast.success("Contestação enviada. A moderação vai analisar.");
    setBlocked(null);
  }
  async function archive() {
    try {
      await state({ data: { matchId, archived: !own?.archived } });
      qc.invalidateQueries({ queryKey: connectionKey(user?.id) });
      query.refetch();
      toast.success(own?.archived ? "Conversa restaurada." : "Conversa arquivada.");
    } catch {
      toast.error("Não foi possível arquivar a conversa.");
    }
  }
  async function end() {
    if (
      !window.confirm(
        "Encerrar esta conexão? As duas pessoas deixam de enviar mensagens, mas o histórico permanece disponível.",
      )
    )
      return;
    try {
      await close({ data: { matchId } });
      query.refetch();
      qc.invalidateQueries({ queryKey: connectionKey(user?.id) });
      toast.success("Conexão encerrada. O histórico foi preservado.");
    } catch {
      toast.error("Não foi possível encerrar a conexão.");
    }
  }
  return (
    <div className="chat-thread-panel">
      <header className="chat-thread-header">
        <Button
          variant="ghost"
          size="icon"
          className="chat-back"
          aria-label="Voltar às conversas"
          onClick={onBack}
        >
          <ArrowLeft />
        </Button>
        <PersonAvatar name={name} path={avatarPath} />
        <div>
          <h2>{name}</h2>
          <p>{role ? `${role} · ${contextTitle}` : contextTitle}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="ml-auto"
              aria-label="Opções da conversa"
              title="Opções da conversa"
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={archive}>
              {own?.archived ? <ArchiveRestore /> : <Archive />}
              {own?.archived ? "Restaurar conversa" : "Arquivar conversa"}
            </DropdownMenuItem>
            {latest?.match.status !== "closed" && (
              <DropdownMenuItem onClick={end}>
                <XCircle />
                Encerrar conexão
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <div className="chat-context">
        <HeartSymbol />
        <span>
          {latest?.match.status === "closed"
            ? "Conexão encerrada. Seu histórico continua disponível."
            : "Deu match! Uma boa conversa é o próximo passo."}
        </span>
      </div>
      {isProtectedMode(latest?.match.mode) && (
        <p className="chat-protection-note">
          <ShieldCheck size={14} />
          Contratação protegida: mensagens com telefone, e-mail, redes sociais, links externos ou
          pagamento fora da plataforma são bloqueadas automaticamente.
        </p>
      )}
      {!connected && (
        <div className="chat-offline">
          <p>A atualização ao vivo foi interrompida.</p>
          <Button variant="link" onClick={() => query.refetch()}>
            <RefreshCw />
            Atualizar mensagens
          </Button>
        </div>
      )}
      <div className="chat-messages" aria-label="Mensagens da conversa">
        {query.hasNextPage && (
          <Button
            variant="ghost"
            className="load-earlier"
            disabled={query.isFetchingNextPage}
            onClick={() => query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? "Carregando…" : "Carregar mensagens anteriores"}
          </Button>
        )}
        {query.isLoading ? (
          <p>Carregando mensagens…</p>
        ) : query.error ? (
          <div className="chat-list-empty">
            <p>Não foi possível carregar esta conversa.</p>
            <Button variant="outline" onClick={() => query.refetch()}>
              Tentar novamente
            </Button>
          </div>
        ) : !unique.length ? (
          <div className="chat-first-message">
            <MessageCircle />
            <h3>Um “olá” pode abrir muitas portas.</h3>
            <p>Apresente-se e conte o que trouxe você até essa conexão.</p>
          </div>
        ) : (
          unique.map((m) => (
            <div key={m.id} className={`chat-bubble ${m.sender_id === user?.id ? "own" : "other"}`}>
              <p>{m.content}</p>
              <div>
                <time dateTime={m.created_at}>
                  {new Date(m.created_at).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
                {m.sender_id === user?.id &&
                  (reader >= m.seq ? (
                    <CheckCheck size={13} aria-label="Lida" />
                  ) : (
                    <Check size={13} aria-label="Enviada" />
                  ))}
              </div>
            </div>
          ))
        )}
        <div ref={bottom} />
      </div>
      {blocked && (
        <div className="chat-blocked" role="alert">
          <strong>{protectedNegotiationMessage}</strong>
          <p>
            Motivo: {moderationReasonLabel[blocked.reason] ?? "Contato externo"} ·{" "}
            {warningLevelLabel[blocked.level] ?? "Orientação"}.{" "}
            {blocked.level === "orientacao"
              ? "Esta é uma orientação. Ajuste o texto e continue por aqui."
              : blocked.level === "advertencia"
                ? "Esta é uma advertência formal. Novas tentativas serão analisadas pela moderação."
                : "Sua conta foi encaminhada para análise da moderação. Nenhuma punição é aplicada sem revisão humana."}
          </p>
          <details>
            <summary>O bloqueio está errado? Contestar</summary>
            <textarea
              value={appeal}
              maxLength={1000}
              onChange={(e) => setAppeal(e.target.value)}
              placeholder="Explique o que você quis enviar"
              aria-label="Contestação do bloqueio"
            />
            <div className="flex gap-2">
              <Button size="sm" disabled={appealing} onClick={sendAppeal}>
                {appealing ? "Enviando…" : "Enviar contestação"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setBlocked(null)}>
                Fechar
              </Button>
            </div>
          </details>
        </div>
      )}
      {latest?.match.status === "closed" ? (
        <div className="chat-closed">
          <XCircle size={16} />
          Esta conexão foi encerrada. Novas mensagens estão desativadas.
        </div>
      ) : (
        <form
          className="chat-composer"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <textarea
            value={content}
            disabled={busy}
            maxLength={4000}
            onChange={(e) => {
              setContent(e.target.value);
              pendingKey.current = undefined;
            }}
            placeholder="Escreva sua mensagem…"
            aria-label="Mensagem para sua conexão"
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Enviar mensagem para conexão"
            disabled={busy || !content.trim()}
          >
            {busy ? <LoaderCircle className="animate-spin" /> : <Send />}
          </Button>
          <span>{content.length}/4000 · Envio somente por você</span>
        </form>
      )}
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  HeartHandshake,
  Heart,
  Bookmark,
  X,
  RotateCcw,
  MapPin,
  UserRound,
  ArrowRight,
  Info,
  Star,
  BriefcaseBusiness,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { publicOptions } from "@/lib/conecta/data.functions";
import { pageHead } from "@/lib/conecta/meta";
import { money } from "@/lib/conecta/pricing";
import { useSession } from "@/components/conecta/session";
import { useConnections, connectionKey } from "@/components/conecta/use-connections";
import { MatchCelebration } from "@/components/conecta/match-celebration";
import { PersonAvatar } from "@/components/conecta/person-avatar";
import { performConnection, undoPass } from "@/lib/conecta/connections.functions";
import {
  modeSchema,
  modeLabel,
  skillCompatibility,
  remainingSuperMatches,
  type ConnectionMode,
} from "@/lib/conecta/connections";
import { toast } from "sonner";
import { RegionSelect } from "@/components/conecta/region-select";
import { inCity } from "@/lib/conecta/regions";
import { Sparkles, Award } from "lucide-react";
export const Route = createFileRoute("/match")({
  head: () =>
    pageHead(
      "Conecta Match",
      "Conexões bilaterais reais, modalidades independentes e Super Matches sem contratação automática.",
    ),
  component: MatchPage,
  loader: ({ context }) => context.queryClient.ensureQueryData(publicOptions),
});
function MatchPage() {
  const { data } = useSuspenseQuery(publicOptions);
  const { user, signIn } = useSession();
  const { data: connections } = useConnections();
  const qc = useQueryClient();
  const connect = useServerFn(performConnection);
  const undo = useServerFn(undoPass);
  const [mode, setMode] = useState<ConnectionMode>("freelancer");
  const [opportunity, setOpportunity] = useState("");
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [last, setLast] = useState<{ id: string; index: number } | null>(null);
  const [match, setMatch] = useState<{
    id: string;
    name: string;
    ownName: string;
    mode: string;
    avatarPath?: string | null;
    ownAvatarPath?: string | null;
  } | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const owned = (connections?.opportunities ?? []).filter((o) => o.category === mode);
  const activeOp = owned.find((o) => o.id === opportunity);
  const [city, setCity] = useState("");
  const [service, setService] = useState("");
  const sortedProfiles = [...data.profiles].sort((a, b) => {
    const aPriority = inCity(a.location, "Brasília") || inCity(a.location, "Valparaíso") || inCity(a.location, "Entorno") ? 1 : 0;
    const bPriority = inCity(b.location, "Brasília") || inCity(b.location, "Valparaíso") || inCity(b.location, "Entorno") ? 1 : 0;
    return bPriority - aPriority;
  });
  const profiles = sortedProfiles.filter(
    (p) =>
      p.id !== user?.id &&
      p.available &&
      inCity(p.location, city) &&
      `${p.title} ${p.skills.join(" ")}`.toLocaleLowerCase().includes(service.trim().toLocaleLowerCase()),
  );
  const profile = profiles[index];
  const compatibility =
    activeOp && profile ? skillCompatibility(activeOp.skills, profile.skills) : null;
  useEffect(() => {
    setIndex(0);
    setLast(null);
    setOpportunity("");
    setExpanded(false);
  }, [mode, user?.id]);
  async function action(a: "interest" | "super" | "pass" | "saved") {
    if (!user) {
      signIn();
      return;
    }
    if (!profile || busy) return;
    if (!connections?.profile?.is_public) {
      toast.error("Publique seu perfil antes de se conectar.");
      return;
    }
    if (mode !== "networking" && !activeOp) {
      toast.error("Escolha uma oportunidade sua para esta conexão.");
      return;
    }
    setBusy(true);
    try {
      const result = await connect({
        data: {
          targetId: profile.id,
          mode,
          action: a,
          ...(activeOp ? { opportunityId: activeOp.id } : {}),
        },
      });
      if (a === "pass") setLast({ id: result.actionId, index });
      setIndex((i) => i + 1);
      setExpanded(false);
      qc.invalidateQueries({ queryKey: connectionKey(user.id) });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      if (result.matchId)
        setMatch({
          id: result.matchId,
          name: profile.name,
          avatarPath: profile.avatar_path,
          ownName: connections.profile.name,
          ownAvatarPath: connections.profile.avatar_path,
          mode,
        });
      else if (a === "super")
        toast.success("Super Match enviado! A pessoa recebeu uma notificação especial.");
      else if (a === "interest")
        toast.success("Interesse enviado. O match depende do interesse da outra pessoa.");
      else if (a === "saved") toast.success("Profissional salvo para esta oportunidade.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível registrar a conexão.");
    } finally {
      setBusy(false);
    }
  }
  async function goBack() {
    if (!last || busy) return;
    setBusy(true);
    try {
      await undo({ data: { actionId: last.id } });
      setIndex(last.index);
      setLast(null);
      qc.invalidateQueries({ queryKey: connectionKey(user?.id) });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível voltar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <HeartHandshake size={15} /> GRANDES OPORTUNIDADES COMEÇAM COM CONEXÕES
          </div>
          <h1>
            Conecta Match <span className="hello-dot">✦</span>
          </h1>
          <p>O interesse se encontra. Uma nova possibilidade se abre.</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/conexoes">
            Minhas conexões <ArrowRight />
          </Link>
        </Button>
      </div>
      <div className="match-modes segmented">
        {modeSchema.options.map((m) => (
          <Button
            variant="ghost"
            key={m}
            className={mode === m ? "selected" : ""}
            onClick={() => setMode(m)}
          >
            {modeLabel[m]}
          </Button>
        ))}
      </div>
      <div className="match-context-bar flex flex-wrap gap-3">
        <label className="field-label min-w-48">
          Perto de você
          <RegionSelect
            value={city}
            onChange={(v) => {
              setCity(v);
              setIndex(0);
            }}
            allowRemote={false}
            emptyLabel="Todo o DF e Entorno"
            ariaLabel="Região do match"
          />
        </label>
        <label className="field-label min-w-48">
          Serviço ou especialidade
          <input
            className="field"
            value={service}
            maxLength={80}
            placeholder="Ex.: eletricista, design, React"
            onChange={(e) => {
              setService(e.target.value);
              setIndex(0);
            }}
          />
        </label>
      </div>
      <div className="match-context-bar">
        {mode === "networking" ? (
          <div>
            <HeartHandshake size={18} />
            <span>Conexões profissionais sem vínculo com uma contratação.</span>
          </div>
        ) : (
          <label className="field-label">
            Conectar para uma oportunidade minha
            <select
              className="field"
              aria-label="Oportunidade para o match"
              value={opportunity}
              onChange={(e) => {
                setOpportunity(e.target.value);
                setIndex(0);
              }}
            >
              <option value="">
                Escolha um{" "}
                {mode === "empregos" ? "emprego" : mode === "servicos" ? "serviço" : "projeto"}{" "}
                publicado
              </option>
              {owned.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <span className="super-quota">
          <Star size={16} />
          {user
            ? remainingSuperMatches(connections?.superUsed ?? 0, connections?.superLimit ?? 10)
            : 10}{" "}
          Super Matches disponíveis hoje
        </span>
      </div>
      {user && !connections?.profile?.is_public && (
        <div className="match-profile-note">
          <Info size={16} />
          <span>Seu perfil precisa estar público para receber e demonstrar interesse.</span>
          <Button asChild variant="link">
            <Link to="/perfil">
              Completar perfil <ArrowRight />
            </Link>
          </Button>
        </div>
      )}
      <div className="match-stage relative">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse" />
        </div>
        {profile ? (
          <>
            <article
              key={`${profile.id}-${mode}`}
              className="professional-card premium-3d-card shadow-2xl transition-all duration-300 hover:scale-[1.01] hover:shadow-primary/20"
              tabIndex={0}
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest("button,a,input")) return;
                pointer.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerUp={(e) => {
                const start = pointer.current;
                pointer.current = null;
                if (!start) return;
                const dx = e.clientX - start.x,
                  dy = e.clientY - start.y;
                if (Math.abs(dx) > 85 && Math.abs(dx) > Math.abs(dy))
                  action(dx > 0 ? "interest" : "pass");
                else if (dy < -85 && Math.abs(dy) > Math.abs(dx)) action("super");
              }}
              onPointerCancel={() => {
                pointer.current = null;
              }}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (["ArrowLeft", "ArrowRight", "ArrowUp"].includes(e.key)) e.preventDefault();
                if (e.key === "ArrowRight") action("interest");
                if (e.key === "ArrowLeft") action("pass");
                if (e.key === "ArrowUp") action("super");
              }}
            >
              <div className="professional-cover">
                <PersonAvatar
                  className="professional-avatar"
                  name={null}
                  path={profile.avatar_path}
                  fallback={<UserRound size={54} />}
                />
                <span className="info-chip">
                  <span className="status-dot" />
                  Disponível
                </span>
              </div>
              <div className="professional-info">
                <h2>{profile.name}</h2>
                <h3>{profile.title}</h3>
                <Link to="/profissional/$id" params={{ id: profile.id }} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                  Ver perfil completo
                </Link>
                <p className="flex items-center gap-2 text-muted-foreground">
                  <MapPin size={15} />
                  {profile.location || "Localização não informada"}
                </p>
                <div className="skill-tags">
                  {profile.skills.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
                {compatibility?.percent !== null && compatibility?.percent !== undefined ? (
                  <div className="compatibility-score">
                    <strong>{compatibility.percent}%</strong>
                    <div>
                      <span>Competências em comum</span>
                      <p>
                        {compatibility.matched.length
                          ? compatibility.matched.join(", ")
                          : "Nenhuma competência declarada em comum."}
                      </p>
                    </div>
                  </div>
                ) : null}
                <p className="professional-bio">
                  {expanded ? profile.bio : profile.bio.slice(0, 160)}
                  {!expanded && profile.bio.length > 160 ? "…" : ""}
                </p>
                <div className="profile-rate">
                  <span>Valor por hora</span>
                  <strong>{profile.hourly_rate ? money(profile.hourly_rate) : "A combinar"}</strong>
                </div>
                <div className="privacy-note">
                  <Info size={16} />
                  <p>
                    {compatibility?.limitation ??
                      "Sem informações suficientes para calcular compatibilidade técnica completa. Competências declaradas pelo profissional."}
                  </p>
                </div>
                <Button variant="link" className="p-0" onClick={() => setExpanded((v) => !v)}>
                  {expanded ? "Recolher perfil" : "Ver perfil completo"} <ArrowRight />
                </Button>
              </div>
            </article>
            <div className="match-actions">
              <Button
                variant="outline"
                size="icon"
                title="Voltar ao último perfil dispensado"
                aria-label="Voltar ao último perfil dispensado"
                disabled={!last || busy}
                onClick={goBack}
              >
                <RotateCcw />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="pass-button"
                title="Passar"
                aria-label="Passar"
                disabled={busy}
                onClick={() => action("pass")}
              >
                <X />
              </Button>
              <Button
                variant="outline"
                size="icon"
                title="Salvar profissional"
                aria-label="Salvar profissional"
                disabled={busy}
                onClick={() => action("saved")}
              >
                <Bookmark />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="super-button"
                title="Super Match"
                aria-label="Enviar Super Match"
                disabled={
                  busy ||
                  (!!user &&
                    remainingSuperMatches(
                      connections?.superUsed ?? 0,
                      connections?.superLimit ?? 10,
                    ) === 0)
                }
                onClick={() => action("super")}
              >
                <Star />
              </Button>
              <Button
                size="icon"
                className="interest-button"
                title="Tenho interesse"
                aria-label="Tenho interesse"
                disabled={busy}
                onClick={() => action("interest")}
              >
                <Heart />
              </Button>
            </div>
          </>
        ) : (
          <div className="match-empty">
            <span className="empty-symbol">
              <HeartHandshake size={42} />
            </span>
            <span className="eyebrow">CONEXÕES REAIS, NO SEU TEMPO</span>
            <h2>
              {index
                ? "Você explorou todos os perfis disponíveis."
                : "A conexão certa ainda está por chegar."}
            </h2>
            <p>
              {index
                ? "Novos talentos vão abrir novas possibilidades."
                : "Os primeiros profissionais estão construindo seus perfis.\nFaça parte dessa comunidade desde o começo."}
            </p>
            <Button asChild>
              <Link to="/perfil">
                Apresentar meu talento <ArrowRight />
              </Link>
            </Button>
            {index > 0 && (
              <Button variant="outline" onClick={() => setIndex(0)}>
                Explorar novamente
              </Button>
            )}
          </div>
        )}
      </div>
      <div className="ai-disclosure">
        <HeartHandshake size={17} />
        <p>
          Match exige interesse das duas partes na mesma oportunidade ou no networking. Nunca
          representa contratação automática.
        </p>
      </div>
      <MatchCelebration match={match} onClose={() => setMatch(null)} />
    </>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { publicOptions } from "@/lib/conecta/data.functions";
import { pageHead } from "@/lib/conecta/meta";
import { money } from "@/lib/conecta/pricing";
import { useSession } from "@/components/conecta/session";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
export const Route = createFileRoute("/match")({
  head: () =>
    pageHead(
      "Conecta Match",
      "Descubra profissionais reais e salve conexões com privacidade, transparência e decisões humanas.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicOptions),
  component: MatchPage,
});
function MatchPage() {
  const { data } = useSuspenseQuery(publicOptions);
  const { user, signIn } = useSession();
  const qc = useQueryClient();
  const [mode, setMode] = useState<"freelancer" | "networking">("freelancer");
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [last, setLast] = useState<{ id: string; index: number } | null>(null);
  const profiles = data.profiles.filter((p) => p.id !== user?.id && p.available);
  const profile = profiles[index];
  async function action(a: "interest" | "pass" | "saved") {
    if (!user) {
      signIn();
      return;
    }
    if (!profile || busy) return;
    setBusy(true);
    const { error } = await supabase
      .from("professional_interests")
      .upsert(
        { user_id: user.id, target_id: profile.id, mode, action: a },
        { onConflict: "user_id,target_id,mode" },
      );
    setBusy(false);
    if (error) {
      toast.error("Não foi possível registrar a conexão.");
      return;
    }
    if (a === "pass") setLast({ id: profile.id, index });
    setIndex((i) => i + 1);
    setExpanded(false);
    qc.invalidateQueries({ queryKey: ["interests"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
    if (a === "interest")
      toast.success(
        "Interesse registrado. Isso não representa uma contratação nem um match bilateral.",
      );
    else if (a === "saved") toast.success("Profissional salvo nas suas conexões.");
  }
  async function undo() {
    if (!last || !user) return;
    const { error } = await supabase
      .from("professional_interests")
      .delete()
      .eq("user_id", user.id)
      .eq("target_id", last.id)
      .eq("mode", mode);
    if (error) {
      toast.error("Não foi possível recuperar o perfil.");
      return;
    }
    setIndex(last.index);
    setLast(null);
    qc.invalidateQueries({ queryKey: ["interests"] });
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
          <p>Pessoas, competências e caminhos que podem se encontrar.</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/conexoes">
            Minhas conexões <ArrowRight />
          </Link>
        </Button>
      </div>
      <div className="match-modes segmented">
        <Button
          variant="ghost"
          className={mode === "freelancer" ? "selected" : ""}
          onClick={() => {
            setMode("freelancer");
            setIndex(0);
            setLast(null);
          }}
        >
          Freelancer
        </Button>
        <Button
          variant="ghost"
          className={mode === "networking" ? "selected" : ""}
          onClick={() => {
            setMode("networking");
            setIndex(0);
            setLast(null);
          }}
        >
          Networking
        </Button>
        <Button asChild variant="ghost">
          <Link to="/oportunidades" search={{ categoria: "servicos" }}>
            Serviços
          </Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/oportunidades" search={{ categoria: "empregos" }}>
            Empregos
          </Link>
        </Button>
      </div>
      <div className="match-stage">
        {profile ? (
          <>
            <article
              className="professional-card"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === "ArrowRight") action("interest");
                if (e.key === "ArrowLeft") action("pass");
              }}
            >
              <div className="professional-cover">
                <div className="professional-avatar">
                  <UserRound size={54} />
                </div>
                <span className="info-chip">
                  <span className="status-dot" />
                  Disponível
                </span>
              </div>
              <div className="professional-info">
                <h2>{profile.name}</h2>
                <h3>{profile.title}</h3>
                <p className="flex items-center gap-2 text-muted-foreground">
                  <MapPin size={15} />
                  {profile.location || "Localização não informada"}
                </p>
                <div className="skill-tags">
                  {profile.skills.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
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
                    Sem dados suficientes para calcular compatibilidade técnica. Competências
                    declaradas pelo profissional.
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
                onClick={undo}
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
          Interesse não é contratação. O match bilateral e os Super Matches serão ativados em uma
          etapa posterior, com regras próprias.
        </p>
      </div>
    </>
  );
}

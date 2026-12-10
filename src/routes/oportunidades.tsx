import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  BriefcaseBusiness,
  Plus,
  Search,
  MapPin,
  ArrowUpRight,
  X,
  Clock,
  CircleCheck,
  Heart,
  Star,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RegionSelect } from "@/components/conecta/region-select";
import { inCity, distanceToLocation, nearestCity } from "@/lib/conecta/regions";
import { LocateFixed } from "lucide-react";
import { serviceIntent } from "@/lib/conecta/service-intent";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { publicOptions } from "@/lib/conecta/data.functions";
import { pageHead } from "@/lib/conecta/meta";
import { money, jobFeeRate } from "@/lib/conecta/pricing";
import { useSession } from "@/components/conecta/session";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { performConnection } from "@/lib/conecta/connections.functions";
import { useConnections, connectionKey } from "@/components/conecta/use-connections";
import { MatchCelebration } from "@/components/conecta/match-celebration";
import { PersonAvatar } from "@/components/conecta/person-avatar";
import { ProposalForm } from "@/components/conecta/proposal-form";
import { ProjectDetails } from "@/components/conecta/project-details";
import { budgetLabel } from "@/lib/conecta/project-brief";
import { serviceCategories, serviceCategoryLabel, type ServiceCategory } from "@/lib/conecta/proposals";
const category = z.enum(["freelancer", "servicos", "empregos"]);
const formSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(4000),
  location: z.string().trim().min(2).max(120),
  budget: z.number().min(0).max(10000000),
  category,
  service_category: z
    .enum(serviceCategories.map((c) => c.key) as [ServiceCategory, ...ServiceCategory[]])
    .nullable(),
});
export const Route = createFileRoute("/oportunidades")({
  head: () =>
    pageHead(
      "Oportunidades",
      "Explore empregos, projetos freelancers e serviços em espaços separados e publique oportunidades reais na CONECTA IA.",
    ),
  validateSearch: z.object({
    q: z.string().optional(),
    publicar: z.coerce.boolean().optional(),
    categoria: category.optional(),
    area: z.string().optional(),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicOptions),
  component: Marketplace,
});
function Marketplace() {
  const { data } = useSuspenseQuery(publicOptions);
  const { user, signIn } = useSession();
  const qc = useQueryClient();
  const connect = useServerFn(performConnection);
  const { data: connections } = useConnections();
  const [match, setMatch] = useState<{
    id: string;
    name: string;
    ownName: string;
    mode: string;
    avatarPath?: string | null;
    ownAvatarPath?: string | null;
  } | null>(null);
  const search = Route.useSearch();
  const [mode, setMode] = useState<"freelancer" | "servicos" | "empregos">(
    search.categoria ?? "freelancer",
  );
  const [q, setQ] = useState(search.q ?? "");
  const [area, setArea] = useState<string>(search.area ?? "");
  const [proposing, setProposing] = useState(false);
  const [publish, setPublish] = useState(search.publicar ?? false);
  const [selected, setSelected] = useState<(typeof data.opportunities)[number] | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    location: "Remoto",
    budget: 0,
    category: mode,
    service_category: null as ServiceCategory | null,
  });
  const [skills, setSkills] = useState("");
  const [city, setCity] = useState("");
  const [here, setHere] = useState<{ point: [number, number]; city: string } | null>(null);
  const [locating, setLocating] = useState(false);
  const [job, setJob] = useState({ contract: "CLT", hours: "", benefits: "", requirements: "" });
  function locate() {
    if (here) { setHere(null); return; }
    if (!("geolocation" in navigator)) { toast.error("Seu navegador não permite localização."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const point: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        const near = nearestCity(point);
        setLocating(false);
        if (!near || near.km > 150) { toast.message("Você parece estar fora do DF e Entorno. Mostrando todas as regiões."); return; }
        setHere({ point, city: `${near.name} - ${near.uf}` });
        setCity("");
        toast.success(`Mostrando primeiro o que está perto de ${near.name}.`);
      },
      () => { setLocating(false); toast.error("Não foi possível pegar sua localização. Verifique a permissão do navegador."); },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  }
  // Publishing is a hirer feature; providers and job seekers showcase work in their profile.
  const canPublish = !user || serviceIntent(user.user_metadata["service_intent"]) === "hire";
  const filtered = data.opportunities.filter(
    (o) =>
      o.category === mode &&
      (mode === "empregos" || !area || o.service_category === area) &&
      inCity(o.location, city) &&
      `${o.title} ${o.description} ${o.skills.join(" ")}`
        .toLocaleLowerCase()
        .includes(q.toLocaleLowerCase()),
  );
  const distOf = (loc: string) => (here ? distanceToLocation(here.point, loc) : null);
  if (here)
    filtered.sort((a, b) => (distOf(a.location) ?? 9999) - (distOf(b.location) ?? 9999));
  async function expressInterest(action: "interest" | "super") {
    if (!user) {
      signIn();
      return;
    }
    if (!selected || busy) return;
    setBusy(true);
    try {
      const result = await connect({
        data: {
          targetId: selected.owner_id,
          mode: category.parse(selected.category),
          action,
          opportunityId: selected.id,
        },
      });
      qc.invalidateQueries({ queryKey: connectionKey(user.id) });
      if (result.matchId) {
        setMatch({
          id: result.matchId,
          name: data.profiles.find((p) => p.id === selected.owner_id)?.name ?? "Sua conexão",
          avatarPath: data.profiles.find((p) => p.id === selected.owner_id)?.avatar_path ?? null,
          ownName: connections?.profile?.name ?? "Você",
          ownAvatarPath: connections?.profile?.avatar_path ?? null,
          mode: selected.category,
        });
        setSelected(null);
      } else
        toast.success(
          action === "super"
            ? "Super Match enviado para esta oportunidade."
            : "Interesse enviado. O match depende do interesse do contratante.",
        );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível registrar o interesse.");
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    if (!user) {
      signIn();
      return;
    }
    if (form.category === "empregos") {
      if (!(form.budget > 0) || job.hours.trim().length < 3 || job.requirements.trim().length < 10) {
        toast.error("Informe salário, jornada e requisitos da vaga (ao menos 10 caracteres).");
        return;
      }
    }
    const p = formSchema.safeParse({
      ...form,
      service_category: form.category === "empregos" ? null : form.service_category,
    });
    if (!p.success) {
      toast.error(
        "Informe título, descrição com ao menos 10 caracteres, localização e orçamento válido.",
      );
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("opportunities").insert({
      ...p.data,
      owner_id: user.id,
      skills: skills
        .split(",")
        .map((s) => s.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 30),
      ...(p.data.category === "empregos"
        ? {
            job_salary: p.data.budget,
            job_contract_type: job.contract,
            job_hours: job.hours.trim().slice(0, 200),
            job_benefits: job.benefits.trim().slice(0, 2000) || null,
            job_requirements: job.requirements.trim().slice(0, 3000),
          }
        : {}),
    });
    setBusy(false);
    if (error) {
      toast.error(
        error.message.startsWith("Para sua segurança") || error.message.startsWith("Informe") || error.message.startsWith("Descreva") ? error.message : "Não foi possível publicar.",
      );
      return;
    }
    setPublish(false);
    setJob({ contract: "CLT", hours: "", benefits: "", requirements: "" });
    setMode(form.category);
    setForm({
      title: "",
      description: "",
      location: "Remoto",
      budget: 0,
      category: form.category,
      service_category: null,
    });
    qc.invalidateQueries({ queryKey: ["public-marketplace"] });
    toast.success("Sua oportunidade foi publicada.");
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <BriefcaseBusiness size={14} /> POSSIBILIDADES COM PROPÓSITO
          </div>
          <h1>Oportunidades</h1>
          <p>O próximo passo da sua carreira pode estar aqui.</p>
        </div>
        {canPublish ? (
          <Button
            onClick={() => {
              if (!user) signIn();
              else setPublish(true);
            }}
          >
            <Plus />
            Publicar vaga ou oportunidade
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link to="/perfil">
              <Plus />
              Publicar meus trabalhos
            </Link>
          </Button>
        )}
      </div>
      <div className="market-toolbar">
        <label className="field-label min-w-48">
          Região
          <RegionSelect value={city} onChange={(v) => { setCity(v); setHere(null); }} allowRemote={false} emptyLabel="Todo o DF e Entorno" ariaLabel="Filtrar por região" />
        </label>
        <Button variant={here ? "default" : "outline"} disabled={locating} onClick={locate}>
          <LocateFixed /> {locating ? "Localizando…" : here ? `Perto de ${here.city.split(" - ")[0]}` : "Perto de mim"}
        </Button>
        <div className="segmented">
          {[
            { key: "freelancer" as const, label: "Freelancers" },
            { key: "servicos" as const, label: "Serviços" },
            { key: "empregos" as const, label: "Empregos" },
          ].map((t) => (
            <Button
              key={t.key}
              variant="ghost"
              className={mode === t.key ? "selected" : ""}
              onClick={() => setMode(t.key)}
            >
              {t.label}
            </Button>
          ))}
        </div>
        <div className="market-search">
          <Search size={17} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por título ou especialidade"
            aria-label="Filtrar oportunidades"
          />
        </div>
        {mode !== "empregos" && (
          <select
            className="field max-w-64"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            aria-label="Categoria de serviço"
          >
            <option value="">Todas as categorias</option>
            {serviceCategories.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="section-heading">
        <h2>
          {mode === "freelancer"
            ? "Projetos para freelancers"
            : mode === "servicos"
              ? "Serviços para contratar"
              : "Vagas de emprego"}
        </h2>
        <span className="muted-chip">
          {filtered.length} {filtered.length === 1 ? "oportunidade" : "oportunidades"}
        </span>
      </div>
      {!filtered.length ? (
        <div className="market-empty">
          <span className="empty-symbol">
            <BriefcaseBusiness size={34} />
          </span>
          <h2>
            {q ? "Nenhum resultado por enquanto." : "O próximo projeto ainda está por chegar."}
          </h2>
          <p>
            {q
              ? "Tente outra especialidade ou categoria."
              : "Estamos construindo uma comunidade de oportunidades reais.\nSua publicação pode ser o começo de uma boa conexão."}
          </p>
          {canPublish && <Button
            variant="outline"
            onClick={() => {
              if (!user) signIn();
              else {
                setForm((v) => ({ ...v, category: mode }));
                setPublish(true);
              }
            }}
          >
            <Plus />
            Publicar a primeira oportunidade
          </Button>}
        </div>
      ) : (
        <div className="market-grid">
          {filtered.map((o) => (
            <article className="opportunity-card" key={o.id}>
              <div className="flex justify-between items-center">
                <span className="tool-icon blue">
                  <BriefcaseBusiness />
                </span>
                <span className="muted-chip">
                  {o.category === "empregos"
                    ? "Emprego"
                    : o.category === "servicos"
                      ? "Serviço"
                      : "Freelancer"}
                </span>
              </div>
              <h3>{o.title}</h3>
              <p>
                {o.description.slice(0, 140)}
                {o.description.length > 140 ? "…" : ""}
              </p>
              {serviceCategoryLabel(o.service_category) && (
                <span className="text-xs font-medium text-primary">
                  {serviceCategoryLabel(o.service_category)}
                </span>
              )}
              <div className="skill-tags">
                {o.skills.slice(0, 4).map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
              <div className="opportunity-meta">
                <span>
                  <MapPin size={14} />
                  {o.location}
                  {here && distOf(o.location) !== null && ` · ~${Math.round(distOf(o.location)!)} km`}
                </span>
                <strong>{budgetLabel(o, money)}</strong>
              </div>
              <Button variant="outline" className="w-full" onClick={() => setSelected(o)}>
                Ver oportunidade <ArrowUpRight />
              </Button>
            </article>
          ))}
        </div>
      )}
      <Dialog open={publish} onOpenChange={setPublish}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogTitle>Uma oportunidade. Muitas possibilidades.</DialogTitle>
          <DialogDescription>
            Publique uma necessidade real e mantenha os dados de contato fora da descrição pública.
          </DialogDescription>
          {!user ? (
            <Button onClick={signIn}>Entrar para publicar</Button>
          ) : (
            <>
              <label className="field-label">
                Tipo de oportunidade
                <select
                  className="field"
                  value={form.category}
                  onChange={(e) => {
                    const v = category.safeParse(e.target.value);
                    if (v.success) setForm((f) => ({ ...f, category: v.data }));
                  }}
                >
                  <option value="freelancer">Projeto freelancer</option>
                  <option value="servicos">Serviço</option>
                  <option value="empregos">Emprego</option>
                </select>
              </label>
              {form.category !== "empregos" ? (
                <div className="flex flex-col gap-3">
                  <p className="text-sm text-muted-foreground">
                    Projetos de freelancer e serviços são publicados em 6 etapas, com objetivo,
                    requisitos, entregáveis, orçamento, prazo e anexos. Isso garante propostas melhores.
                    A Conecta Briefing IA pode montar tudo com você.
                  </p>
                  <Button asChild>
                    <Link to="/publicar-projeto" search={{ tipo: form.category }} onClick={() => setPublish(false)}>
                      <Plus /> Começar o cadastro do projeto
                    </Link>
                  </Button>
                </div>
              ) : (
                <>
                <label className="field-label">
                  Título
                  <input
                    className="field"
                    value={form.title}
                    maxLength={160}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  Descrição e entregáveis
                  <textarea
                    className="field min-h-28"
                    value={form.description}
                    maxLength={4000}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  />
                </label>
                <div className="field-grid">
                  <label className="field-label">
                    Localização
                    <RegionSelect
                      value={form.location}
                      onChange={(v) => setForm((f) => ({ ...f, location: v }))}
                    />
                  </label>
                  <label className="field-label">
                    {form.category === "empregos" ? "Salário mensal (R$)" : "Orçamento (R$)"}
                    <input
                      type="number"
                      min="0"
                      max="10000000"
                      className="field"
                      value={form.budget}
                      onChange={(e) => setForm((f) => ({ ...f, budget: Number(e.target.value) }))}
                    />
                  </label>
                </div>
                {form.category === "empregos" && (
                  <>
                    <div className="field-grid">
                      <label className="field-label">
                        Tipo de contratação
                        <select className="field" value={job.contract} onChange={(e) => setJob((j) => ({ ...j, contract: e.target.value }))}>
                          {["CLT", "PJ", "Estágio", "Temporário", "Jovem aprendiz"].map((c) => <option key={c}>{c}</option>)}
                        </select>
                      </label>
                      <label className="field-label">
                        Jornada
                        <input className="field" placeholder="Ex.: seg a sex, 8h às 17h" value={job.hours} maxLength={200} onChange={(e) => setJob((j) => ({ ...j, hours: e.target.value }))} />
                      </label>
                    </div>
                    <label className="field-label">
                      Requisitos
                      <textarea className="field min-h-20" placeholder="Formação, experiência, habilidades obrigatórias" value={job.requirements} maxLength={3000} onChange={(e) => setJob((j) => ({ ...j, requirements: e.target.value }))} />
                    </label>
                    <label className="field-label">
                      Benefícios
                      <textarea className="field min-h-16" placeholder="Vale-transporte, alimentação, plano de saúde…" value={job.benefits} maxLength={2000} onChange={(e) => setJob((j) => ({ ...j, benefits: e.target.value }))} />
                    </label>
                    {form.budget > 0 && (
                      <p className="form-note" data-testid="job-fee">
                        Taxa da Conecta IA, paga só pela empresa quando alguém for contratado: {jobFeeRate(form.budget)}% do
                        primeiro salário = <strong>{money(Math.round(form.budget * jobFeeRate(form.budget)) / 100)}</strong>.
                        Faixas: até R$ 2.000 = 20%, até R$ 5.000 = 30%, acima = 40%.
                      </p>
                    )}
                  </>
                )}
                <label className="field-label">
                  Competências, separadas por vírgula
                  <input
                    className="field"
                    value={skills}
                    maxLength={2000}
                    onChange={(e) => setSkills(e.target.value)}
                  />
                </label>
                <Button disabled={busy} onClick={submit}>
                  <Plus />
                  {busy ? "Publicando…" : "Publicar oportunidade"}
                </Button>
                </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!selected}
        onOpenChange={() => {
          setSelected(null);
          setProposing(false);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogTitle>{selected?.title}</DialogTitle>
          <DialogDescription>
            {selected?.location} · {selected ? budgetLabel(selected, money) : ""}
          </DialogDescription>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{selected?.description}</p>
          {selected && selected.category !== "empregos" && <ProjectDetails details={selected.details} />}
          {selected && selected.category === "empregos" && selected.job_salary && (
            <div className="grid gap-1 text-sm" data-testid="job-details">
              <p><strong>Contratação:</strong> {selected.job_contract_type}</p>
              <p><strong>Jornada:</strong> {selected.job_hours}</p>
              <p className="whitespace-pre-wrap"><strong>Requisitos:</strong> {selected.job_requirements}</p>
              {selected.job_benefits && <p className="whitespace-pre-wrap"><strong>Benefícios:</strong> {selected.job_benefits}</p>}
            </div>
          )}
          <div className="skill-tags">
            {selected?.skills.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
          {(() => {
            const owner = data.profiles.find((p) => p.id === selected?.owner_id);
            return owner ? (
              <div className="flex items-center gap-3 border-t border-border pt-4">
                <PersonAvatar name={owner.name} path={owner.avatar_path} />
                <div className="min-w-0">
                  <strong className="block truncate text-sm">{owner.name}</strong>
                  <span className="text-xs text-muted-foreground">Publicado por</span>
                </div>
              </div>
            ) : null;
          })()}
          {user && selected?.owner_id === user.id ? (
            <Button
              variant="outline"
              onClick={async () => {
                if (!selected || !window.confirm("Encerrar esta oportunidade?")) return;
                const { error } = await supabase
                  .from("opportunities")
                  .update({ status: "closed" })
                  .eq("id", selected.id);
                if (error) toast.error("Não foi possível encerrar.");
                else {
                  setSelected(null);
                  qc.invalidateQueries({ queryKey: ["public-marketplace"] });
                  toast.success("Oportunidade encerrada.");
                }
              }}
            >
              <CircleCheck />
              Encerrar oportunidade
            </Button>
          ) : selected && proposing ? (
            <ProposalForm
              opportunityId={selected.id}
              suggestedAmount={selected.budget}
              onCancel={() => setProposing(false)}
              onSent={() => {
                setProposing(false);
                setSelected(null);
              }}
            />
          ) : (
            <div>
              {selected?.category !== "empregos" && (
                <Button
                  className="w-full mt-3"
                  variant="secondary"
                  onClick={() => (user ? setProposing(true) : signIn())}
                >
                  <Send />
                  Enviar proposta gratuita
                </Button>
              )}
              <div className="flex gap-2 mt-3">
                <Button
                  className="flex-1"
                  disabled={busy}
                  onClick={() => expressInterest("interest")}
                >
                  <Heart />
                  {selected?.category === "empregos"
                    ? "Tenho interesse na vaga"
                    : "Tenho interesse"}
                </Button>
                <Button variant="outline" disabled={busy} onClick={() => expressInterest("super")}>
                  <Star />
                  Super Match
                </Button>
              </div>
              <p className="form-note">
                O interesse fica vinculado a esta oportunidade. A conversa abre apenas quando for
                mútuo; nenhum contrato é criado.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <MatchCelebration match={match} onClose={() => setMatch(null)} />
    </>
  );
}

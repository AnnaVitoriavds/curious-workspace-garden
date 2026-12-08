import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  Check,
  CircleDollarSign,
  ClipboardList,
  Compass,
  FilePlus2,
  FileSignature,
  GraduationCap,
  HeartHandshake,
  LayoutGrid,
  MapPin,
  MessageCircle,
  NotebookPen,
  PencilLine,
  Search,
  Sparkles,
  Target,
  Users,
  WalletCards,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PersonAvatar } from "./person-avatar";
import { money } from "@/lib/conecta/pricing";
import { profileProgress } from "@/lib/conecta/navigation";
import { serviceCategoryLabel } from "@/lib/conecta/proposals";
import { budgetLabel } from "@/lib/conecta/project-brief";
import type { useDashboard } from "./use-dashboard";

type Dash = NonNullable<ReturnType<typeof useDashboard>["data"]>;
type Opportunity = {
  id: string;
  title: string;
  description: string;
  category: string;
  service_category: string | null;
  skills: string[];
  location: string;
  budget: number;
  budget_mode: string | null;
  budget_min: number | null;
  budget_max: number | null;
  owner_id: string;
};
type Person = {
  id: string;
  name: string;
  title: string;
  location: string;
  skills: string[];
  available: boolean;
  avatar_path: string | null;
  service_intent: string | null;
};

const reduceMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function CountUp({ value, format }: { value: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    if (reduceMotion()) return setShown(value);
    const start = performance.now();
    const base = from.current;
    let frame = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 700);
      const eased = 1 - (1 - k) ** 3;
      setShown(base + (value - base) * eased);
      if (k < 1) frame = requestAnimationFrame(tick);
      else from.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  const n = Math.round(shown);
  return <>{format ? format(n) : n.toLocaleString("pt-BR")}</>;
}

function Stat({
  label,
  value,
  icon: Icon,
  hint,
  to,
  format,
  tone = "emerald",
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  hint: string;
  to?: "/propostas" | "/contratos" | "/match" | "/oportunidades" | "/perfil" | "/conversas" | "/publicar-projeto";
  format?: (n: number) => string;
  tone?: "emerald" | "gold" | "ink";
}) {
  const body = (
    <>
      <span className={`cx-stat-icon ${tone}`}>
        <Icon size={18} />
      </span>
      <span className="cx-stat-label">{label}</span>
      <strong className="cx-stat-value">
        <CountUp value={value} {...(format ? { format } : {})} />
      </strong>
      <span className="cx-stat-hint">{hint}</span>
    </>
  );
  return to ? (
    <Link to={to} className="cx-stat cx-rise">
      {body}
    </Link>
  ) : (
    <div className="cx-stat cx-rise">{body}</div>
  );
}

function Hero({
  kicker,
  title,
  text,
  children,
  side,
}: {
  kicker: string;
  title: ReactNode;
  text: string;
  children?: ReactNode;
  side?: ReactNode;
}) {
  return (
    <section className="cx-hero">
      <div className="cx-hero-orbs" aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <div className="cx-hero-copy">
        <span className="cx-kicker">
          <Sparkles size={13} /> {kicker}
        </span>
        <h1>{title}</h1>
        <p>{text}</p>
        {children}
      </div>
      {side && <div className="cx-hero-side">{side}</div>}
    </section>
  );
}

function SectionHead({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="cx-section-head">
      <div className="min-w-0">
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      {action}
    </div>
  );
}

function ProgressRing({ percent }: { percent: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 80 80" className="cx-ring" role="img" aria-label={`Perfil ${percent}% completo`}>
      <circle cx="40" cy="40" r={r} className="cx-ring-track" />
      <circle
        cx="40"
        cy="40"
        r={r}
        className="cx-ring-value"
        strokeDasharray={c}
        strokeDashoffset={c - (c * percent) / 100}
      />
      <text x="40" y="45" textAnchor="middle">
        {percent}%
      </text>
    </svg>
  );
}

function ProfileCard({ d, name }: { d: Dash; name: string }) {
  const p = d.profile;
  const prog = profileProgress({ ...(p ?? {}), portfolio: d.portfolio });
  return (
    <div className="cx-profile-card">
      <div className="flex items-center gap-3">
        <PersonAvatar name={p?.name ?? name} path={p?.avatar_path} className="cx-avatar-lg" />
        <div className="min-w-0">
          <strong className="block truncate">{p?.name || name}</strong>
          <span className="block truncate text-sm opacity-75">
            {p?.title || "Adicione sua especialidade"}
          </span>
          <span className={`cx-availability ${p?.available ? "is-on" : ""}`}>
            {p?.available ? "Disponível para projetos" : "Indisponível no momento"}
          </span>
        </div>
      </div>
      <div className="cx-profile-progress">
        <ProgressRing percent={prog.percent} />
        <div className="min-w-0">
          <span className="text-sm font-semibold">Progresso do perfil</span>
          {prog.missing.length ? (
            <p className="text-xs opacity-75">Falta: {prog.missing.slice(0, 2).map((m) => m.label.toLowerCase()).join(", ")}</p>
          ) : (
            <p className="text-xs opacity-75">Perfil completo. Excelente apresentação!</p>
          )}
        </div>
      </div>
      <Button asChild variant="secondary" size="sm" className="w-full">
        <Link to="/perfil">
          <PencilLine /> Editar perfil
        </Link>
      </Button>
    </div>
  );
}

const aiTools: { title: string; text: string; tool: "Carreira" | "Price" | "Proposta" | "Assistente" | "Analisa"; icon: LucideIcon }[] = [
  { title: "Criar meu currículo", text: "Organize sua trajetória com clareza.", tool: "Carreira", icon: NotebookPen },
  { title: "Melhorar meu perfil", text: "Destaque o que você faz de melhor.", tool: "Assistente", icon: BadgeCheck },
  { title: "Precificar um serviço", text: "Chegue a um valor justo.", tool: "Price", icon: CircleDollarSign },
  { title: "Criar uma proposta", text: "Apresente seu trabalho com confiança.", tool: "Proposta", icon: FileSignature },
  { title: "Simular uma entrevista", text: "Treine respostas com calma.", tool: "Carreira", icon: MessageCircle },
  { title: "Desenvolver meu portfólio", text: "Mostre projetos que convencem.", tool: "Assistente", icon: LayoutGrid },
  { title: "Planejar minha carreira", text: "Defina seus próximos passos.", tool: "Carreira", icon: Target },
  { title: "Encontrar cursos", text: "Aprenda o que o mercado pede.", tool: "Carreira", icon: GraduationCap },
];

function AiSection({ title, tip, tools }: { title: string; tip: string; tools: typeof aiTools }) {
  return (
    <section className="cx-ai">
      <div className="cx-ai-head">
        <span className="cx-ai-orb" aria-hidden />
        <div className="min-w-0">
          <h2>{title}</h2>
          <p>{tip}</p>
        </div>
      </div>
      <div className="cx-ai-grid">
        {tools.map((t) => (
          <Link key={t.title} to="/ia" search={{ tool: t.tool }} className="cx-ai-card">
            <t.icon size={18} />
            <strong>{t.title}</strong>
            <span>{t.text}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function sharedSkills(mine: string[], wanted: string[]) {
  const set = new Set(mine.map((s) => s.toLowerCase().trim()));
  return wanted.filter((w) => set.has(w.toLowerCase().trim()));
}

function OpportunityDeck({ items, skills, empty }: { items: Opportunity[]; skills: string[]; empty: ReactNode }) {
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [leaving, setLeaving] = useState<string | null>(null);
  const ranked = [...items]
    .map((o) => ({ o, shared: sharedSkills(skills, o.skills) }))
    .sort((a, b) => b.shared.length - a.shared.length)
    .filter((x) => !dismissed.includes(x.o.id))
    .slice(0, 4);
  if (!ranked.length) return <>{empty}</>;
  return (
    <div className="cx-op-grid">
      {ranked.map(({ o, shared }) => (
        <article key={o.id} className={`cx-op cx-rise ${leaving === o.id ? "is-leaving" : ""}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="cx-chip">
              {o.category === "empregos" ? "Emprego" : (serviceCategoryLabel(o.service_category) ?? (o.category === "servicos" ? "Serviço" : "Freelancer"))}
            </span>
            <span className="cx-chip muted">
              <MapPin size={12} /> {o.location || "Remoto"}
            </span>
          </div>
          <h3>{o.title}</h3>
          <p className="cx-op-desc">{o.description}</p>
          <div className="cx-op-meta">
            <span>
              <WalletCards size={14} /> {budgetLabel(o, money)}
            </span>
          </div>
          {o.skills.length > 0 && (
            <div className="cx-skill-row">
              {o.skills.slice(0, 4).map((s) => (
                <span key={s} className={shared.includes(s) ? "is-shared" : ""}>
                  {shared.includes(s) && <Check size={11} />} {s}
                </span>
              ))}
            </div>
          )}
          <p className="cx-reason">
            {shared.length
              ? `Por que aparece aqui: pede ${shared.length} de ${o.skills.length} habilidades que estão no seu perfil.`
              : skills.length
                ? "Publicada recentemente. Nenhuma das suas habilidades foi pedida."
                : "Adicione habilidades ao perfil para ver a compatibilidade."}
          </p>
          <div className="cx-op-actions">
            <Button
              variant="outline"
              size="icon"
              aria-label={`Não tenho interesse em ${o.title}`}
              title="Agora não"
              onClick={() => {
                setLeaving(o.id);
                setTimeout(() => setDismissed((d) => [...d, o.id]), reduceMotion() ? 0 : 260);
              }}
            >
              <X />
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to="/oportunidades" search={{ q: o.title }}>
                Ver detalhes
              </Link>
            </Button>
            <Button asChild size="sm" className="ml-auto">
              <Link to="/oportunidades" search={{ q: o.title }}>
                <HeartHandshake /> Tenho interesse
              </Link>
            </Button>
          </div>
        </article>
      ))}
    </div>
  );
}

function Empty({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="cx-empty">
      <span>
        <Icon size={26} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

/* ---------- Prestador de serviços ---------- */
export function ProviderDashboard({ d, name, opportunities }: { d: Dash; name: string; opportunities: Opportunity[] }) {
  const open = opportunities.filter((o) => o.category !== "empregos");
  return (
    <div className="cx-dash">
      <Hero
        kicker="SUA CENTRAL DE OPORTUNIDADES"
        title={<>Olá, {name}! Sua próxima oportunidade está mais perto do que você imagina.</>}
        text="Acompanhe propostas, conexões e projetos em um só lugar. Para profissionais, a Conecta IA é sempre gratuita."
        side={<ProfileCard d={d} name={name} />}
      >
        <div className="cx-hero-actions">
          <Button asChild size="lg">
            <Link to="/oportunidades" search={{ categoria: "freelancer" }}>
              Explorar projetos <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="cx-ghost-light">
            <Link to="/match">
              <HeartHandshake /> Abrir o Match
            </Link>
          </Button>
        </div>
      </Hero>
      <div className="cx-stats">
        <Stat label="Novas oportunidades" value={open.length} icon={Compass} hint="Projetos e serviços publicados" to="/oportunidades" />
        <Stat label="Matches" value={d.matches} icon={HeartHandshake} hint="Interesse das duas partes" to="/match" tone="gold" />
        <Stat label="Propostas enviadas" value={d.sent} icon={FileSignature} hint={`${d.sentOpen} aguardando resposta`} to="/propostas" />
        <Stat label="Projetos em andamento" value={d.providerActive} icon={ClipboardList} hint="Contratos ativos" to="/contratos" tone="ink" />
        <Stat
          label="Em contratos ativos"
          value={d.providerActiveValue}
          icon={WalletCards}
          hint="Valor combinado. O pagamento protegido está em implantação."
          format={(n) => money(n)}
          tone="gold"
        />
        <Stat label="Cursos e certificados" value={d.courses + d.certificates} icon={GraduationCap} hint="Informados no seu portfólio" to="/perfil" />
      </div>
      <SectionHead
        title="Oportunidades recomendadas"
        text="Ordenadas pelas habilidades do seu perfil. Nada de porcentagens inventadas."
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to="/oportunidades">
              Ver todas <ArrowUpRight />
            </Link>
          </Button>
        }
      />
      <OpportunityDeck
        items={open}
        skills={d.profile?.skills ?? []}
        empty={
          <Empty
            icon={Compass}
            title="Ainda não há projetos publicados"
            text="Assim que contratantes publicarem projetos, eles aparecem aqui. Enquanto isso, fortaleça seu portfólio."
            action={
              <Button asChild variant="outline">
                <Link to="/perfil">Publicar meus trabalhos</Link>
              </Button>
            }
          />
        }
      />
      <AiSection
        title="Meu Assistente IA"
        tip={
          (d.profile?.skills ?? []).length < 3
            ? "Sugestão: liste ao menos três habilidades no perfil. Assim as recomendações ficam mais precisas."
            : "Sugestão: use o Precificar um serviço antes de enviar sua próxima proposta."
        }
        tools={aiTools}
      />
    </div>
  );
}

/* ---------- Quem busca emprego ---------- */
const applicationSteps = ["Enviada", "Em análise", "Entrevista", "Avaliação", "Resultado"];

export function JobDashboard({ d, name, opportunities }: { d: Dash; name: string; opportunities: Opportunity[] }) {
  const jobs = opportunities.filter((o) => o.category === "empregos");
  return (
    <div className="cx-dash">
      <Hero
        kicker="EMPREGABILIDADE E CAPACITAÇÃO"
        title={<>Sua próxima conquista profissional começa aqui, {name}.</>}
        text="Encontre vagas da sua região, organize seu currículo e desenvolva novas habilidades. Tudo gratuito para você."
        side={<ProfileCard d={d} name={name} />}
      >
        <div className="cx-hero-actions">
          <Button asChild size="lg">
            <Link to="/oportunidades" search={{ categoria: "empregos" }}>
              Ver vagas <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="cx-ghost-light">
            <Link to="/ia" search={{ tool: "Carreira" }}>
              <NotebookPen /> Criar meu currículo
            </Link>
          </Button>
        </div>
      </Hero>
      <div className="cx-stats">
        <Stat label="Vagas publicadas" value={jobs.length} icon={BriefcaseBusiness} hint="No DF e Entorno" to="/oportunidades" />
        <Stat label="Conexões" value={d.matches} icon={HeartHandshake} hint="Interesse das duas partes" to="/match" tone="gold" />
        <Stat label="Cursos" value={d.courses} icon={GraduationCap} hint="Informados no seu portfólio" to="/perfil" />
        <Stat label="Certificados" value={d.certificates} icon={BadgeCheck} hint="Informados no seu portfólio" to="/perfil" tone="ink" />
      </div>
      <section className="cx-panel">
        <SectionHead title="Como acompanhar uma candidatura" text="Cada candidatura passa por estas etapas." />
        <ol className="cx-timeline">
          {applicationSteps.map((s, i) => (
            <li key={s}>
              <span>{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      </section>
      <SectionHead title="Vagas recomendadas" text="Ordenadas pelas habilidades do seu perfil." />
      <OpportunityDeck
        items={jobs}
        skills={d.profile?.skills ?? []}
        empty={
          <Empty
            icon={BriefcaseBusiness}
            title="Nenhuma vaga publicada por enquanto"
            text="Quando empresas da região publicarem vagas, elas aparecem aqui primeiro."
          />
        }
      />
      <AiSection
        title="Prepare-se para sua próxima oportunidade"
        tip="A IA ajuda a melhorar o currículo, treinar entrevistas e escolher o que aprender a seguir."
        tools={aiTools.filter((t) => ["Criar meu currículo", "Simular uma entrevista", "Planejar minha carreira", "Encontrar cursos"].includes(t.title))}
      />
    </div>
  );
}

/* ---------- Contratante (pessoa física) ---------- */
const searchExamples = [
  "Preciso de alguém para criar meu site",
  "Quero contratar um designer",
  "Preciso reformar minha casa",
  "Quero contratar um fotógrafo",
  "Preciso de um profissional de marketing",
];
const hireCategories: { key: string; label: string; icon: LucideIcon }[] = [
  { key: "tecnologia", label: "Tecnologia", icon: LayoutGrid },
  { key: "design", label: "Design", icon: PencilLine },
  { key: "marketing", label: "Marketing", icon: Target },
  { key: "beleza", label: "Beleza", icon: Sparkles },
  { key: "educacao", label: "Educação", icon: GraduationCap },
  { key: "engenharia", label: "Construção", icon: Building2 },
  { key: "residenciais", label: "Serviços residenciais", icon: Check },
  { key: "audiovisual", label: "Audiovisual", icon: CalendarClock },
  { key: "consultoria", label: "Consultoria", icon: BriefcaseBusiness },
  { key: "outros", label: "Outros serviços", icon: Compass },
];

function BriefSearch() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  return (
    <form
      className="cx-brief-search"
      onSubmit={(e) => {
        e.preventDefault();
        void navigate({ to: "/publicar-projeto", search: { ideia: text.trim() || undefined } });
      }}
    >
      <Search size={20} />
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Descreva o serviço que você precisa."
        aria-label="Descreva o serviço que você precisa"
        maxLength={500}
      />
      <Button type="submit">
        <Sparkles /> Montar com IA
      </Button>
      <div className="cx-examples">
        {searchExamples.map((ex) => (
          <button key={ex} type="button" onClick={() => setText(ex)}>
            {ex}
          </button>
        ))}
      </div>
    </form>
  );
}

function PeopleGrid({ people, selfId }: { people: Person[]; selfId: string }) {
  const list = people.filter((p) => p.id !== selfId && p.service_intent !== "hire").slice(0, 6);
  if (!list.length)
    return (
      <Empty
        icon={Users}
        title="A comunidade de profissionais está crescendo"
        text="Publique seu projeto: profissionais da região recebem e enviam propostas."
      />
    );
  return (
    <div className="cx-people">
      {list.map((p) => (
        <article key={p.id} className="cx-person cx-rise">
          <PersonAvatar name={p.name} path={p.avatar_path} className="cx-avatar-lg" />
          <div className="min-w-0">
            <strong className="block truncate">{p.name || "Profissional"}</strong>
            <span className="block truncate text-sm text-muted-foreground">{p.title || "Especialidade não informada"}</span>
            <span className={`cx-availability ${p.available ? "is-on" : ""}`}>
              {p.available ? "Disponível" : "Agenda cheia"}
            </span>
          </div>
          {p.skills.length > 0 && (
            <div className="cx-skill-row">
              {p.skills.slice(0, 3).map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
          )}
          <p className="cx-reason">
            <MapPin size={12} /> {p.location || "Cidade não informada"}
          </p>
          <Button asChild size="sm" variant="outline" className="w-full">
            <Link to="/match">
              <HeartHandshake /> Ver no Match
            </Link>
          </Button>
        </article>
      ))}
    </div>
  );
}

function HiringCenter({ d }: { d: Dash }) {
  const rows: { label: string; value: number; to: "/oportunidades" | "/propostas" | "/contratos"; icon: LucideIcon }[] = [
    { label: "Projetos publicados", value: d.published, to: "/oportunidades", icon: FilePlus2 },
    { label: "Propostas recebidas", value: d.received, to: "/propostas", icon: FileSignature },
    { label: "Aguardando sua resposta", value: d.receivedOpen, to: "/propostas", icon: CalendarClock },
    { label: "Contratos aguardando aceite", value: d.hirerPending, to: "/contratos", icon: ClipboardList },
    { label: "Contratações em andamento", value: d.hirerActive, to: "/contratos", icon: BriefcaseBusiness },
  ];
  return (
    <section className="cx-panel">
      <SectionHead
        title="Central de contratações"
        text={`Contratações ativas somam ${money(d.hirerActiveValue)}, já com a taxa de intermediação. Pagamentos ainda não são processados pela plataforma.`}
      />
      <div className="cx-center">
        {rows.map((r) => (
          <Link key={r.label} to={r.to} className="cx-center-row">
            <r.icon size={17} />
            <span className="min-w-0 truncate">{r.label}</span>
            <strong>
              <CountUp value={r.value} />
            </strong>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function HirerDashboard({ d, name, people, selfId }: { d: Dash; name: string; people: Person[]; selfId: string }) {
  return (
    <div className="cx-dash">
      <Hero
        kicker="DESCOBRIR E CONTRATAR"
        title={<>Olá, {name}! O que você precisa realizar hoje?</>}
        text="Conte com suas palavras. O Conecta Briefing IA transforma sua ideia em um projeto claro para profissionais da região."
      >
        <BriefSearch />
      </Hero>
      <div className="cx-cta-row">
        <Button asChild size="lg" className="cx-cta">
          <Link to="/publicar-projeto">
            <FilePlus2 /> Publicar novo projeto
          </Link>
        </Button>
        <p className="text-sm text-muted-foreground">
          Publicar é gratuito. Você só paga a taxa de intermediação quando fecha uma contratação.
        </p>
      </div>
      <SectionHead title="Categorias" text="Escolha uma área para começar o projeto." />
      <div className="cx-cats">
        {hireCategories.map((c) => (
          <Link
            key={c.key}
            to="/publicar-projeto"
            search={{ ideia: `Preciso de um profissional de ${(serviceCategoryLabel(c.key) ?? c.label).toLowerCase()}` }}
            className="cx-cat"
          >
            <c.icon size={20} />
            <span>{c.label}</span>
          </Link>
        ))}
      </div>
      <HiringCenter d={d} />
      <SectionHead
        title="Profissionais na comunidade"
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to="/match">
              Abrir o Match <ArrowUpRight />
            </Link>
          </Button>
        }
      />
      <PeopleGrid people={people} selfId={selfId} />
    </div>
  );
}

/* ---------- Empresa ---------- */
export function CompanyDashboard({ d, company, people, selfId }: { d: Dash; company: string; people: Person[]; selfId: string }) {
  const shortcuts: { label: string; icon: LucideIcon; to: "/publicar-projeto" | "/oportunidades" | "/match" | "/conexoes" | "/contratos"; search?: Record<string, unknown> }[] = [
    { label: "Publicar projeto freelancer", icon: FilePlus2, to: "/publicar-projeto" },
    { label: "Publicar vaga de emprego", icon: BriefcaseBusiness, to: "/oportunidades", search: { publicar: true, categoria: "empregos" } },
    { label: "Encontrar profissionais", icon: Users, to: "/match" },
    { label: "Banco de talentos", icon: HeartHandshake, to: "/conexoes" },
    { label: "Gerar briefing com IA", icon: Sparkles, to: "/publicar-projeto", search: { ideia: "" } },
    { label: "Gerenciar contratações", icon: ClipboardList, to: "/contratos" },
  ];
  return (
    <div className="cx-dash">
      <Hero
        kicker={company.toUpperCase()}
        title="Transforme suas demandas em resultados com os profissionais certos."
        text="Projetos freelancers e recrutamento ficam em ambientes separados, com números reais da sua operação."
      />
      <div className="cx-shortcuts">
        {shortcuts.map((s) => (
          <Link key={s.label} to={s.to} search={s.search as never} className="cx-shortcut">
            <s.icon size={18} />
            <span>{s.label}</span>
            <ArrowUpRight size={15} className="ml-auto shrink-0" />
          </Link>
        ))}
      </div>
      <div className="cx-split">
        <section className="cx-panel">
          <SectionHead title="Contratação de freelancers e prestadores" />
          <div className="cx-stats cx-stats-tight">
            <Stat label="Projetos ativos" value={d.published} icon={FilePlus2} hint="Publicados por você" to="/oportunidades" />
            <Stat label="Propostas recebidas" value={d.received} icon={FileSignature} hint={`${d.receivedOpen} aguardando resposta`} to="/propostas" tone="gold" />
            <Stat label="Profissionais contratados" value={d.hirerActive} icon={Users} hint="Contratos ativos" to="/contratos" />
            <Stat label="Investimento em serviços" value={d.hirerActiveValue} icon={WalletCards} hint="Contratos ativos, com taxa" format={(n) => money(n)} tone="ink" />
          </div>
        </section>
        <section className="cx-panel">
          <SectionHead title="Recrutamento e seleção de funcionários" />
          <div className="cx-stats cx-stats-tight">
            <Stat label="Vagas publicadas" value={d.jobs} icon={BriefcaseBusiness} hint="Vagas de emprego nunca cobram candidatos" to="/oportunidades" />
            <Stat label="Conexões" value={d.matches} icon={HeartHandshake} hint="Interesse das duas partes" to="/match" tone="gold" />
          </div>
        </section>
      </div>
      <HiringCenter d={d} />
      <SectionHead title="Banco de talentos" />
      <PeopleGrid people={people} selfId={selfId} />
    </div>
  );
}

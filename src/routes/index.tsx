import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, BriefcaseBusiness, GraduationCap, Handshake, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/conecta/session";
import { publicOptions } from "@/lib/conecta/data.functions";
import { pageHead } from "@/lib/conecta/meta";
import { serviceIntent } from "@/lib/conecta/service-intent";
import { useDashboard } from "@/components/conecta/use-dashboard";
import {
  CompanyDashboard,
  CountUp,
  HirerDashboard,
  JobDashboard,
  ProviderDashboard,
} from "@/components/conecta/dashboards";
import workspace from "@/assets/conecta-workspace.jpg.asset.json";

export const Route = createFileRoute("/")({
  head: () => {
    const head = pageHead(
      "Seu espaço profissional",
      "Conecte oportunidades, valorize suas competências e encontre o próximo passo da sua carreira na CONECTA IA.",
    );
    return {
      meta: [
        ...head.meta,
        { property: "og:image", content: workspace.url },
        { name: "twitter:image", content: workspace.url },
      ],
    };
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(publicOptions),
  component: Home,
});

function Home() {
  const { user, loading } = useSession();
  const { data } = useSuspenseQuery(publicOptions);
  const dash = useDashboard(user?.id);
  if (!user) return loading ? <HomeSkeleton /> : <Welcome jobs={data.opportunities.length} people={data.profiles.length} />;
  if (!dash.data) return <HomeSkeleton />;
  const first =
    (typeof user.user_metadata["full_name"] === "string"
      ? user.user_metadata["full_name"].split(" ")[0]
      : null) ||
    dash.data.profile?.name?.split(" ")[0] ||
    "por aqui";
  const intent = serviceIntent(user.user_metadata["service_intent"]);
  if (intent === "hire")
    return dash.data.company ? (
      <CompanyDashboard d={dash.data} company={dash.data.company} people={data.profiles} selfId={user.id} />
    ) : (
      <HirerDashboard d={dash.data} name={first} people={data.profiles} selfId={user.id} />
    );
  if (intent === "job") return <JobDashboard d={dash.data} name={first} opportunities={data.opportunities} />;
  return <ProviderDashboard d={dash.data} name={first} opportunities={data.opportunities} />;
}

function HomeSkeleton() {
  return (
    <div className="cx-dash" aria-busy="true" aria-label="Carregando seu painel">
      <div className="cx-skeleton h-64" />
      <div className="cx-stats">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="cx-skeleton h-32" />
        ))}
      </div>
      <div className="cx-skeleton h-48" />
    </div>
  );
}

const paths = [
  { key: "provide" as const, title: "Quero oferecer meus serviços", text: "Projetos, clientes e renda. Gratuito.", icon: BriefcaseBusiness },
  { key: "job" as const, title: "Quero encontrar um emprego", text: "Vagas, currículo e capacitação. Gratuito.", icon: GraduationCap },
  { key: "hire" as const, title: "Quero contratar profissionais", text: "Publique projetos e receba propostas.", icon: Handshake },
];

function Welcome({ jobs, people }: { jobs: number; people: number }) {
  return (
    <div className="cx-dash">
      <section className="cx-hero cx-hero-welcome">
        <div className="cx-hero-orbs" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <div className="cx-hero-copy">
          <span className="cx-kicker">
            <Sparkles size={13} /> DF E ENTORNO
          </span>
          <h1>O futuro do trabalho começa com a conexão certa.</h1>
          <p>
            Profissionais, candidatos, clientes e empresas da região em uma plataforma com Match
            inteligente, propostas claras e contratações seguras.
          </p>
          <div className="cx-hero-actions">
            <Button asChild size="lg">
              <Link to="/entrar" search={{ modo: "cadastro" }}>
                Criar conta gratuita <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="cx-ghost-light">
              <Link to="/oportunidades">Ver oportunidades</Link>
            </Button>
          </div>
        </div>
        <div className="cx-hero-side cx-hero-numbers">
          <div>
            <strong>
              <CountUp value={jobs} />
            </strong>
            <span>oportunidades publicadas</span>
          </div>
          <div>
            <strong>
              <CountUp value={people} />
            </strong>
            <span>perfis públicos</span>
          </div>
          <p>
            <ShieldCheck size={14} /> Números reais da plataforma.
          </p>
        </div>
      </section>
      <div className="cx-paths">
        {paths.map((p) => (
          <Link key={p.key} to="/entrar" search={{ perfil: p.key, modo: "cadastro" }} className="cx-path cx-rise">
            <span className="cx-stat-icon emerald">
              <p.icon size={20} />
            </span>
            <strong>{p.title}</strong>
            <span>{p.text}</span>
            <ArrowRight size={18} className="cx-path-arrow" />
          </Link>
        ))}
      </div>
    </div>
  );
}

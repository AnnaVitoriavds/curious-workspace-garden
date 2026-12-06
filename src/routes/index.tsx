import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  HeartHandshake,
  Sparkles,
  Calculator,
  FileText,
  ShieldCheck,
  Compass,
  CircleCheck,
  TrendingUp,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/conecta/session";
import { Assistant } from "@/components/conecta/assistant";
import { publicOptions } from "@/lib/conecta/data.functions";
import { pageHead } from "@/lib/conecta/meta";
import { supabase } from "@/integrations/supabase/client";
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
  component: Dashboard,
});
function Dashboard() {
  const { user, signIn } = useSession();
  const { data } = useSuspenseQuery(publicOptions);
  const { data: stats } = useQuery({
    queryKey: ["dashboard", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [pricing, interests] = await Promise.all([
        supabase.from("pricing_simulations").select("id", { count: "exact", head: true }),
        supabase
          .from("professional_matches")
          .select("id", { count: "exact", head: true })
          .eq("status", "active"),
      ]);
      return { pricing: pricing.count ?? 0, interests: interests.count ?? 0 };
    },
  });
  const name =
    typeof user?.user_metadata["full_name"] === "string"
      ? user.user_metadata["full_name"].split(" ")[0]
      : null;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="status-dot" /> SEU FUTURO COMEÇA COM UMA CONEXÃO
          </div>
          <h1>
            {name ? `Bom ter você aqui, ${name}.` : "Seu próximo capítulo começa aqui."}
            <span className="hello-dot">✦</span>
          </h1>
          <p>Oportunidades certas, conexões reais e inteligência para ir além.</p>
          <p className="mt-2 text-sm font-medium text-primary">
            Plataforma 100% gratuita. Quem contrata paga apenas uma taxa conforme o valor de cada
            projeto.
          </p>
        </div>
        <Button asChild variant="outline" className="heading-button">
          <Link to="/perfil">
            <UserIcon />
            Meu perfil <ArrowUpRight />
          </Link>
        </Button>
      </div>
      <section className="welcome-banner">
        <img src={workspace.url} alt="Profissionais colaborando em um espaço de trabalho" />
        <div className="banner-shade" />
        <div className="banner-copy">
          <span className="banner-eyebrow">
            <Sparkles size={14} /> CONEXÕES QUE TRANSFORMAM
          </span>
          <h2>
            Talento encontra
            <br />
            oportunidade.
            <br />
            <span>Você encontra seu lugar.</span>
          </h2>
          <p>
            Um novo jeito de conectar o que você sabe
            <br className="desktop-break" /> ao que o mundo precisa.
          </p>
          <Button asChild>
            <Link to="/oportunidades">
              Explorar oportunidades <ArrowRight />
            </Link>
          </Button>
        </div>
        <span className="banner-caption">
          <ShieldCheck size={14} /> Mais humano. Mais inteligente.
        </span>
      </section>
      <div className="metric-grid">
        {[
          {
            label: "Oportunidades disponíveis",
            value: data.opportunities.length,
            icon: BriefcaseBusiness,
            detail: "Empregos, projetos e serviços",
            tone: "lavender",
          },
          {
            label: "Suas conexões",
            value: stats?.interests ?? 0,
            icon: HeartHandshake,
            detail: "Matches com interesse das duas partes",
            tone: "pink",
          },
          {
            label: "Simulações de preço",
            value: stats?.pricing ?? 0,
            icon: TrendingUp,
            detail: "O valor do seu trabalho, com clareza",
            tone: "mint",
          },
          {
            label: "Profissionais na comunidade",
            value: data.profiles.length,
            icon: UsersIcon,
            detail: "Competências que se complementam",
            tone: "blue",
          },
        ].map((m) => (
          <div className="metric" key={m.label}>
            <div className="metric-label">
              {m.label}
              <span className={`metric-icon ${m.tone}`}>
                <m.icon size={17} />
              </span>
            </div>
            <strong>{m.value.toString().padStart(2, "0")}</strong>
            <p>{m.detail}</p>
          </div>
        ))}
      </div>
      <div className="section-heading">
        <div>
          <h2>
            Seu potencial, com um impulso da IA <Sparkles size={19} />
          </h2>
          <p>Menos dúvidas. Mais possibilidades.</p>
        </div>
        <Button asChild variant="link">
          <Link to="/ia">
            Conhecer todas <ArrowRight />
          </Link>
        </Button>
      </div>
      <div className="feature-grid">
        <Link to="/match" className="feature-card">
          <span className="tool-icon lavender">
            <HeartHandshake />
          </span>
          <span className="feature-kicker">A CONEXÃO CERTA</span>
          <h3>
            Conecta Match <ArrowUpRight />
          </h3>
          <p>Encontre profissionais que se conectam ao seu próximo projeto.</p>
          <span className="feature-bottom">
            Explorar conexões <ArrowRight size={16} />
          </span>
        </Link>
        <Link to="/price" className="feature-card">
          <span className="tool-icon mint">
            <Calculator />
          </span>
          <span className="feature-kicker">O VALOR JUSTO</span>
          <h3>
            Conecta Price IA <ArrowUpRight />
          </h3>
          <p>Transforme seu escopo em um preço que valoriza o seu trabalho.</p>
          <span className="feature-bottom">
            Calcular meu preço <ArrowRight size={16} />
          </span>
        </Link>
        <Link to="/ia" search={{ tool: "Briefing" }} className="feature-card">
          <span className="tool-icon peach">
            <FileText />
          </span>
          <span className="feature-kicker">DO PLANO À PRÁTICA</span>
          <h3>
            Conecta Briefing IA <ArrowUpRight />
          </h3>
          <p>Organize sua ideia e dê o primeiro passo para tirar um projeto do papel.</p>
          <span className="feature-bottom">
            Estruturar minha ideia <ArrowRight size={16} />
          </span>
        </Link>
      </div>
      <div className="dashboard-bottom">
        <section>
          <div className="section-heading">
            <div>
              <h2>Encontre sua próxima oportunidade</h2>
              <p>Grandes caminhos começam com o primeiro passo.</p>
            </div>
            <Button asChild variant="ghost" size="icon" aria-label="Ver oportunidades">
              <Link to="/oportunidades">
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
          {data.opportunities.length ? (
            <div className="opportunity-preview">
              {data.opportunities.slice(0, 3).map((o) => (
                <Link key={o.id} to="/oportunidades" className="opportunity-row">
                  <span className="tool-icon blue">
                    <BriefcaseBusiness />
                  </span>
                  <div>
                    <strong>{o.title}</strong>
                    <p>
                      {o.location} ·{" "}
                      {o.category === "empregos"
                        ? "Emprego"
                        : o.category === "servicos"
                          ? "Serviço"
                          : "Freelancer"}
                    </p>
                  </div>
                  <ArrowUpRight size={17} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-opportunity">
              <span className="empty-symbol">
                <Compass size={30} />
              </span>
              <h3>Há espaço para novas possibilidades.</h3>
              <p>
                A comunidade está começando. Que tal publicar
                <br />a primeira oportunidade?
              </p>
              <Button asChild variant="outline">
                <Link to="/oportunidades" search={{ publicar: true }}>
                  Publicar oportunidade <ArrowUpRight />
                </Link>
              </Button>
            </div>
          )}
        </section>
        <Assistant compact />
      </div>
      <section className="journey-band">
        <span className="tool-icon lavender">
          <Layers />
        </span>
        <div>
          <h3>Seu talento merece ser visto.</h3>
          <p>Complete seu perfil e abra a porta para novas conexões.</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/perfil">
            Construir meu perfil <ArrowRight />
          </Link>
        </Button>
      </section>
    </>
  );
}
function UserIcon() {
  return <CircleCheck size={16} />;
}
function UsersIcon() {
  return <HeartHandshake size={17} />;
}

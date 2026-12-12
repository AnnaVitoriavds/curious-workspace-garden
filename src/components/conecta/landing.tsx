import { Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Download,
  FileSignature,
  GraduationCap,
  Handshake,
  HeartHandshake,
  MapPin,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import { BrandMark } from "./brand-mark";
import { CountUp } from "./dashboards";
import { useFeeBrackets } from "./use-fee-brackets";
import workspace from "@/assets/conecta-workspace.jpg.asset.json";

const profiles = [
  {
    key: "provide" as const,
    icon: BriefcaseBusiness,
    title: "Ofereça seus serviços",
    text: "Mostre seu trabalho em um portfólio, receba projetos da sua região e envie propostas claras.",
    cta: "Quero oferecer serviços",
  },
  {
    key: "job" as const,
    icon: GraduationCap,
    title: "Encontre um emprego",
    text: "Vagas do DF e Entorno, perfil com formação e cursos, e conexões diretas com quem contrata.",
    cta: "Quero um emprego",
  },
  {
    key: "hire" as const,
    icon: Handshake,
    title: "Contrate profissionais",
    text: "Descreva o que precisa com ajuda da IA, receba propostas e feche contratos com valores claros.",
    cta: "Quero contratar",
  },
];

const features = [
  { icon: HeartHandshake, title: "Match inteligente", text: "Conexões por habilidades, serviço e cidade. A conversa só abre quando os dois querem." },
  { icon: Wand2, title: "Briefing com IA", text: "Conte sua ideia em poucas palavras e a IA organiza um projeto completo para você revisar." },
  { icon: FileSignature, title: "Propostas e contratos", text: "Escopo, prazo e valor congelados, com aceite das duas partes antes de começar." },
  { icon: MessagesSquare, title: "Conversa protegida", text: "Chat privado entre as partes, com proteção contra golpes e pagamentos por fora." },
  { icon: BadgeCheck, title: "Portfólio e Academy", text: "Trabalhos, cursos e certificados no seu perfil para provar o que você sabe fazer." },
  { icon: MapPin, title: "Feito para a região", text: "Cidades do Distrito Federal e Entorno, e trabalho remoto para quem quiser." },
];

const steps = [
  { n: "01", title: "Crie sua conta grátis", text: "Escolha seu objetivo: oferecer serviços, buscar emprego ou contratar." },
  { n: "02", title: "Monte seu perfil", text: "Foto, habilidades, cidade e portfólio. Quanto mais completo, melhores os matches." },
  { n: "03", title: "Conecte-se", text: "Dê match, converse, envie propostas e feche contratos com segurança." },
];

export function Landing({ jobs, people }: { jobs: number; people: number }) {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstall, setShowInstall] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstall(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) {
      // Fallback message if prompt isn't immediately captured
      alert("Para instalar o aplicativo, use a opção 'Adicionar à Tela Inicial' ou 'Instalar app' no menu do seu navegador.");
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
      setShowInstall(false);
    }
  };

  const { brackets } = useFeeBrackets();
  const rates = brackets.map((b) => b.rate);
  const min = rates.length ? Math.min(...rates) : 0;
  const max = rates.length ? Math.max(...rates) : 0;
  return (
    <div className="cx-lp">
      <header className="cx-lp-nav">
        <Link to="/" className="cx-lp-brand" aria-label="CONECTA IA, início">
          <BrandMark size={34} />
          <span>
            Conecta <b>IA</b>
          </span>
        </Link>
        <nav aria-label="Seções" className="cx-lp-links">
          <a href="#perfis">Para quem</a>
          <a href="#recursos">Recursos</a>
          <a href="#como-funciona">Como funciona</a>
          <a href="#precos">Preços</a>
        </nav>
        <div className="cx-lp-nav-actions">
          <button onClick={handleInstall} className="cx-lp-btn outline" title="Instalar Aplicativo">
            <Download size={16} /> Instalar
          </button>
          <Link to="/entrar" className="cx-lp-btn ghost">
            Entrar
          </Link>
          <Link to="/entrar" search={{ modo: "cadastro" }} className="cx-lp-btn primary">
            Criar conta
          </Link>
        </div>
      </header>

      <section className="cx-lp-hero">
        <div className="cx-lp-glow" aria-hidden />
        <div className="cx-lp-hero-copy">
          <span className="cx-lp-pill">
            <Sparkles size={14} /> Plataforma de trabalho do DF e Entorno
          </span>
          <h1>
            O futuro do trabalho começa com a <em>conexão certa.</em>
          </h1>
          <p>
            Profissionais, candidatos, clientes e empresas da região em um só lugar, com Match inteligente,
            propostas claras e contratos com aceite das duas partes.
          </p>
          <div className="cx-lp-hero-actions">
            <Link to="/entrar" search={{ modo: "cadastro" }} className="cx-lp-btn primary lg">
              Começar grátis <ArrowRight size={18} />
            </Link>
            <button onClick={handleInstall} className="cx-lp-btn outline lg">
              <Download size={18} /> Instalar App
            </button>
          </div>
          <ul className="cx-lp-trust">
            <li>
              <ShieldCheck size={16} /> Gratuito para todos
            </li>
            <li>
              <ShieldCheck size={16} /> Sem pagamentos por fora
            </li>
          </ul>
        </div>
        <div className="cx-lp-visual">
          <img src={workspace.url} alt="Profissionais trabalhando juntos" fetchPriority="high" />
          <div className="cx-lp-float a">
            <HeartHandshake size={18} />
            <div>
              <strong>Vocês fizeram uma conexão!</strong>
              <span>Match por habilidades e cidade</span>
            </div>
          </div>
          <div className="cx-lp-float b">
            <strong>
              <CountUp value={jobs} />
            </strong>
            <span>oportunidades publicadas</span>
          </div>
          <div className="cx-lp-float c">
            <strong>
              <CountUp value={people} />
            </strong>
            <span>perfis públicos</span>
          </div>
        </div>
      </section>

      <section id="perfis" className="cx-lp-section">
        <div className="cx-lp-head">
          <span className="cx-lp-eyebrow">Para quem é</span>
          <h2>Um caminho para cada objetivo</h2>
        </div>
        <div className="cx-lp-profiles">
          {profiles.map((p) => (
            <Link key={p.key} to="/entrar" search={{ perfil: p.key, modo: "cadastro" }} className="cx-lp-profile">
              <span className="cx-lp-icon">
                <p.icon size={22} />
              </span>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
              <span className="cx-lp-more">
                {p.cta} <ArrowRight size={16} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section id="recursos" className="cx-lp-section">
        <div className="cx-lp-head">
          <span className="cx-lp-eyebrow">Recursos</span>
          <h2>Tudo o que uma boa contratação precisa</h2>
        </div>
        <div className="cx-lp-features">
          {features.map((f) => (
            <article key={f.title} className="cx-lp-feature">
              <f.icon size={22} />
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="como-funciona" className="cx-lp-section">
        <div className="cx-lp-head">
          <span className="cx-lp-eyebrow">Como funciona</span>
          <h2>Em três passos você já está conectado</h2>
        </div>
        <ol className="cx-lp-steps">
          {steps.map((s) => (
            <li key={s.n}>
              <span>{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="precos" className="cx-lp-section">
        <div className="cx-lp-pricing">
          <div>
            <span className="cx-lp-eyebrow">Preços</span>
            <h2>Grátis para usar. Sempre.</h2>
            <p>
              Criar conta, montar o perfil, dar match e conversar não custa nada. Só quem contrata paga uma taxa
              sobre o valor do projeto, de {min}% a {max}% conforme a faixa. Quem presta o serviço recebe o valor
              combinado inteiro.
            </p>
          </div>
          <ul>
            {brackets.map((b, i) => (
              <li key={i}>
                <span>{b.upTo === null ? "Acima disso" : `Até R$ ${b.upTo.toLocaleString("pt-BR")}`}</span>
                <strong>{b.rate}%</strong>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="cx-lp-cta">
        <h2>Sua próxima oportunidade está a uma conexão de distância.</h2>
        <Link to="/entrar" search={{ modo: "cadastro" }} className="cx-lp-btn gold lg">
          Criar minha conta grátis <ArrowRight size={18} />
        </Link>
      </section>

      <footer className="cx-lp-foot">
        <span>
          <BrandMark size={22} /> CONECTA IA · Distrito Federal e Entorno
        </span>
        <Link to="/termos">Termos de uso</Link>
      </footer>
    </div>
  );
}

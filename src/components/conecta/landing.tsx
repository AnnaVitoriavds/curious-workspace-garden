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
  Code2,
  Smartphone,
  Cpu,
  Bot,
  TrendingUp,
  Lightbulb,
  MessageCircle,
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
    text: "Mostre seu trabalho em um portfólio sofisticado, receba projetos da sua região e envie propostas claras.",
    cta: "Quero oferecer serviços",
  },
  {
    key: "job" as const,
    icon: GraduationCap,
    title: "Encontre um emprego",
    text: "Vagas do DF e Entorno, perfil com formação e conexões diretas com quem contrata.",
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
  { icon: HeartHandshake, title: "Match inteligente", text: "Conexões por habilidades, serviço e cidade com inteligência avançada." },
  { icon: Wand2, title: "Briefing com IA", text: "Conte sua ideia em poucas palavras e a IA organiza um projeto completo para você." },
  { icon: FileSignature, title: "Propostas e contratos", text: "Escopo, prazo e valor congelados com aceite digital das duas partes." },
  { icon: MessagesSquare, title: "Conversa protegida", text: "Chat privado entre as partes com blindagem contra contatos externos." },
  { icon: BadgeCheck, title: "Portfólio & Academy", text: "Trabalhos, cursos e certificados no seu perfil de alto padrão." },
  { icon: MapPin, title: "Feito para o DF e Entorno", text: "Conexões regionais estratégicas com suporte a trabalho remoto." },
];

const avTechServices = [
  { icon: Code2, title: "Desenvolvimento de Sites", desc: "Websites institucionais, landing pages e portais de alta conversão." },
  { icon: Smartphone, title: "Aplicativos Mobile", desc: "Apps nativos e híbridos para iOS e Android com performance extrema." },
  { icon: Cpu, title: "Sistemas Personalizados", desc: "Softwares sob medida para automatizar e escalar a sua operação." },
  { icon: Bot, title: "Inteligência Artificial", desc: "Integração de LLMs, assistentes virtuais e machine learning." },
  { icon: TrendingUp, title: "Automações de Processos", desc: "Integração de APIs, robôs e fluxos automatizados inteligentes." },
  { icon: Lightbulb, title: "Marketing Digital & Consultoria", desc: "Estratégias de crescimento e arquitetura tecnológica corporativa." },
];

const steps = [
  { n: "01", title: "Crie sua conta grátis", text: "Escolha seu objetivo: oferecer serviços, buscar emprego ou contratar." },
  { n: "02", title: "Monte seu perfil", text: "Foto, habilidades, cidade e portfólio. Perfil completo atrai mais matches." },
  { n: "03", title: "Conecte-se e prospere", text: "Dê match, converse, envie propostas e feche contratos com segurança." },
];

export function Landing({ jobs, people }: { jobs: number; people: number }) {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) {
      alert("Para instalar o aplicativo, use a opção 'Adicionar à Tela Inicial' ou 'Instalar app' no menu do seu navegador.");
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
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
          <BrandMark size={38} />
          <span>
            Conecta <b>IA</b>
          </span>
        </Link>
        <nav aria-label="Seções" className="cx-lp-links">
          <a href="#perfis">Para quem</a>
          <a href="#recursos">Recursos</a>
          <a href="#avtech">AV TECH</a>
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
            <Sparkles size={14} /> Ecossistema Inteligente de Trabalho • DF & Entorno
          </span>
          <h1>
            O futuro do trabalho com <em>sofisticação e IA.</em>
          </h1>
          <p>
            Profissionais, candidatos e empresas conectados através de match inteligente, propostas claras
            e contratos seguros com padrão internacional.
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
              <ShieldCheck size={16} /> Gratuito para talentos
            </li>
            <li>
              <ShieldCheck size={16} /> Transações blindadas
            </li>
          </ul>
        </div>
        <div className="cx-lp-visual">
          <img src={workspace.url} alt="Profissionais trabalhando juntos" fetchPriority="high" />
          <div className="cx-lp-float a">
            <HeartHandshake size={18} />
            <div>
              <strong>Match perfeito estabelecido!</strong>
              <span>Verde esmeralda & dourado champagne</span>
            </div>
          </div>
          <div className="cx-lp-float b">
            <strong>
              <CountUp value={jobs} />
            </strong>
            <span>vagas e projetos ativos</span>
          </div>
          <div className="cx-lp-float c">
            <strong>
              <CountUp value={people} />
            </strong>
            <span>especialistas na rede</span>
          </div>
        </div>
      </section>

      <section id="perfis" className="cx-lp-section">
        <div className="cx-lp-head">
          <span className="cx-lp-eyebrow">Para quem é</span>
          <h2>Excelência em cada objetivo profissional</h2>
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
          <span className="cx-lp-eyebrow">Recursos Premium</span>
          <h2>Tecnologia de ponta para suas negociações</h2>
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

      {/* AV TECH showcase section */}
      <section id="avtech" className="cx-lp-section">
        <div className="cx-lp-pricing" style={{ background: "linear-gradient(135deg, oklch(0.2 0.04 163 / 0.8), oklch(0.16 0.02 165 / 0.9))", border: "1px solid oklch(0.8 0.1 78 / 0.3)" }}>
          <div>
            <span className="cx-lp-eyebrow" style={{ color: "var(--gold)" }}>Desenvolvimento & Inovação</span>
            <h2 style={{ color: "oklch(0.96 0.008 85)", marginTop: "8px" }}>Aplicativo desenvolvido pela AV TECH — Soluções Digitais</h2>
            <p style={{ color: "oklch(0.82 0.015 165)", marginTop: "14px" }}>
              Transformamos ideias complexas em plataformas digitais de alto impacto. Conheça nossos serviços especializados para impulsionar o seu negócio rumo à liderança de mercado.
            </p>
            <div style={{ marginTop: "24px", display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
              <a
                href="https://wa.me/5561993985621"
                target="_blank"
                rel="noreferrer"
                className="cx-lp-btn gold lg"
                style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
              >
                <MessageCircle size={18} /> WhatsApp: (61) 99398-5621
              </a>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "12px" }}>
            {avTechServices.map((svc) => (
              <div
                key={svc.title}
                style={{
                  padding: "16px",
                  borderRadius: "16px",
                  background: "oklch(1 0 0 / 0.04)",
                  border: "1px solid oklch(1 0 0 / 0.08)",
                  backdropFilter: "blur(12px)",
                }}
              >
                <svc.icon size={20} style={{ color: "var(--gold)", marginBottom: "8px" }} />
                <h4 style={{ fontSize: "14.5px", fontWeight: 700, color: "oklch(0.95 0.01 85)" }}>{svc.title}</h4>
                <p style={{ fontSize: "12.5px", color: "oklch(0.78 0.01 165)", marginTop: "4px", lineHeight: 1.4 }}>{svc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="como-funciona" className="cx-lp-section">
        <div className="cx-lp-head">
          <span className="cx-lp-eyebrow">Como funciona</span>
          <h2>Três passos simples para iniciar</h2>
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
            <span className="cx-lp-eyebrow">Modelo transparente</span>
            <h2>Gratuito para usar. Sempre.</h2>
            <p>
              Criar conta, montar o perfil e conversar é 100% gratuito. Apenas quem contrata projetos paga uma taxa
              justa sobre o valor fechado, variando de {min}% a {max}% conforme a faixa.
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
        <h2>Sua próxima conquista profissional começa agora.</h2>
        <Link to="/entrar" search={{ modo: "cadastro" }} className="cx-lp-btn gold lg">
          Criar minha conta grátis <ArrowRight size={18} />
        </Link>
      </section>

      <footer className="cx-lp-foot">
        <span>
          <BrandMark size={22} /> CONECTA IA • Desenvolvido por AV TECH — Soluções Digitais ((61) 99398-5621)
        </span>
        <div style={{ display: "flex", gap: "16px" }}>
          <a href="https://wa.me/5561993985621" target="_blank" rel="noreferrer" style={{ color: "var(--gold)", fontWeight: 600 }}>
            WhatsApp (61) 99398-5621
          </a>
          <Link to="/termos">Termos de uso</Link>
        </div>
      </footer>
    </div>
  );
}

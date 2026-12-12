import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { useState } from "react";
import {
  Sparkles,
  HeartHandshake,
  Calculator,
  FileText,
  MessagesSquare,
  ScanLine,
  GraduationCap,
  ListTodo,
  Radar,
  ArrowUpRight,
  Wallet,
  CreditCard,
  CheckCircle2,
  FileDown,
  Users,
  Briefcase,
  TrendingUp,
  Clock,
  HelpCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Assistant, type Tool } from "@/components/conecta/assistant";
import { BriefingAssistant } from "@/components/conecta/briefing-assistant";
import { useSession } from "@/components/conecta/session";
import { pageHead } from "@/lib/conecta/meta";
import { useServerFn } from "@tanstack/react-start";
import { startCreditCheckout, useCreditWallet } from "@/lib/conecta/credits.functions";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const toolSchema = z.enum([
  "Assistente",
  "Price",
  "Briefing",
  "Proposta",
  "Negocia",
  "Analisa",
  "Carreira",
  "Project",
  "Curriculo",
  "Entrevista",
  "Recomenda"
]);

export const Route = createFileRoute("/ia")({
  head: () =>
    pageHead(
      "IA Conecta",
      "Central sofisticada de inteligência artificial para briefings, propostas, precificação, currículos ATS, entrevistas e gestão de projetos.",
    ),
  validateSearch: z.object({ tool: toolSchema.optional() }),
  component: AIPage,
});

function AIPage() {
  const { tool } = Route.useSearch();
  const { user, signIn } = useSession();
  const [selected, setSelected] = useState<Tool>(tool ?? "Assistente");
  const [briefingOpen, setBriefingOpen] = useState(false);
  const [buying, setBuying] = useState(false);
  const startCheckout = useServerFn(startCreditCheckout);

  const { data: wallet, refetch: refetchWallet } = useQuery({
    queryKey: ["ai-wallet", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("ai_wallets").select("*").eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: creditHistory = [] } = useQuery({
    queryKey: ["ai-credit-history", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("credit_purchases").select("*").order("created_at", { ascending: false }).limit(10);
      if (error) throw error;
      return data ?? [];
    },
  });

  async function handleBuyCredits() {
    if (!user) {
      signIn();
      return;
    }
    setBuying(true);
    try {
      const res = await startCheckout({ data: { origin: window.location.origin } });
      if (res?.url) {
        window.location.href = res.url;
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao iniciar pagamento no Mercado Pago.");
      setBuying(false);
    }
  }

  const tools = [
    {
      name: "Price" as const,
      desc: "Clareza para valorizar seu trabalho e calcular margens.",
      icon: Calculator,
      tone: "mint",
    },
    {
      name: "Briefing" as const,
      desc: "Crie briefings estruturados passo a passo com a IA.",
      icon: FileText,
      tone: "peach",
    },
    {
      name: "Proposta" as const,
      desc: "Gere propostas comerciais vencedoras e detalhadas.",
      icon: FileText,
      tone: "blue",
    },
    {
      name: "Negocia" as const,
      desc: "Simule negociações e resolva impasses com confiança.",
      icon: MessagesSquare,
      tone: "pink",
    },
    {
      name: "Analisa" as const,
      desc: "Avalie requisitos e viabilidade de projetos.",
      icon: ScanLine,
      tone: "blue",
    },
    {
      name: "Carreira" as const,
      desc: "Desenvolva seu próximo capítulo profissional.",
      icon: GraduationCap,
      tone: "lavender",
    },
    {
      name: "Project" as const,
      desc: "Organize etapas, prazos e entregas do projeto.",
      icon: ListTodo,
      tone: "mint",
    },
    {
      name: "Curriculo" as const,
      desc: "Crie currículos otimizados para ATS e exporte em PDF.",
      icon: FileDown,
      tone: "blue",
    },
    {
      name: "Entrevista" as const,
      desc: "Prepare-se para entrevistas com perguntas simuladas e dicas.",
      icon: Users,
      tone: "peach",
    },
    {
      name: "Recomenda" as const,
      desc: "Receba recomendações inteligentes de profissionais e vagas.",
      icon: TrendingUp,
      tone: "lavender",
    },
  ];

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} /> CENTRAL DE INTELIGÊNCIA ARTIFICIAL CONECTA
          </div>
          <h1>
            IA Conecta<span className="hello-dot">✦</span>
          </h1>
          <p>Ferramentas profissionais, carteira de créditos e assistência inteligente com decisões humanas.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="info-chip">
            <span className="status-dot" /> Essencial: 20 consultas/dia grátis
          </span>
        </div>
      </div>

      {/* CARTEIRA IA */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-card border rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-muted-foreground mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Wallet size={16} /> Consultas Diárias Grátis
              </span>
              <span className="text-xs">Reseta à meia-noite</span>
            </div>
            <div className="text-3xl font-bold">
              {wallet ? `${wallet.daily_used ?? 0} / 20` : "20 / 20"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Disponível gratuitamente para todos os usuários e profissionais.
            </p>
          </div>
        </div>

        <div className="bg-card border rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-muted-foreground mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={16} /> Créditos Extras IA
              </span>
              <span className="text-xs font-semibold text-primary">R$ 19,90 / 100 consultas</span>
            </div>
            <div className="text-3xl font-bold">
              {wallet?.extra_credits ?? 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Consultas extras adquiridas não expiram e são usadas após o limite diário.
            </p>
          </div>
          <div className="mt-4">
            <Button className="w-full gap-2" onClick={handleBuyCredits} disabled={buying}>
              <CreditCard size={16} /> {buying ? "Processando…" : "Comprar +100 Consultas (R$ 19,90)"}
            </Button>
          </div>
        </div>

        <div className="bg-card border rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-muted-foreground mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Clock size={16} /> Histórico Financeiro
              </span>
              <span className="text-xs">Mercado Pago</span>
            </div>
            <div className="text-sm font-medium mt-1">
              {creditHistory.length ? (
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {creditHistory.slice(0, 3).map((item) => (
                    <div key={item.id} className="flex justify-between text-xs">
                      <span>{item.credits} créditos</span>
                      <span className={item.status === "paid" ? "text-success font-semibold" : "text-amber-500"}>
                        {item.status === "paid" ? "Aprovado" : item.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-xs">Nenhuma recarga extra realizada.</p>
              )}
            </div>
          </div>
          <div className="mt-4 text-xs text-muted-foreground flex items-center gap-1">
            <CheckCircle2 size={14} className="text-success" /> Pix e Cartão via Mercado Pago
          </div>
        </div>
      </div>

      <div className="ai-tools-grid">
        <Link to="/match" className="ai-tool">
          <span className="tool-icon lavender">
            <HeartHandshake />
          </span>
          <h3>
            Conecta Match <ArrowUpRight size={17} />
          </h3>
          <p>Conheça profissionais e oportunidades da comunidade.</p>
        </Link>

        {tools.map((t) => (
          <Button
            variant="outline"
            key={t.name}
            className={`ai-tool ${selected === t.name ? "selected" : ""}`}
            onClick={() => {
              if (t.name === "Briefing") {
                setBriefingOpen(true);
              } else {
                setSelected(t.name);
              }
            }}
          >
            <span className={`tool-icon ${t.tone}`}>
              <t.icon />
            </span>
            <h3>
              Conecta {t.name} <ArrowUpRight size={17} />
            </h3>
            <p>{t.desc}</p>
          </Button>
        ))}

        <div className="ai-tool radar-tool">
          <span className="tool-icon peach">
            <Radar />
          </span>
          <h3>Conecta Radar</h3>
          <p>Indicadores em tempo real baseados no volume de contratações reais da comunidade.</p>
          <span className="muted-chip">Ativo com dados de mercado</span>
        </div>
      </div>

      <Assistant key={selected} tool={selected} />

      <BriefingAssistant
        open={briefingOpen}
        onOpenChange={setBriefingOpen}
        onUse={(res) => {
          setSelected("Proposta");
          toast.success("Briefing gerado com sucesso! Redirecionado para criar proposta.");
        }}
      />

      <div className="ai-disclosure mt-8">
        <Sparkles size={15} />
        <p>
          Profissionais e candidatos utilizam todas as funcionalidades essenciais gratuitamente (20 consultas por dia). Precisa de mais? O plano extra oferece 100 consultas adicionais por R$ 19,90 sem expirar.
        </p>
      </div>
    </>
  );
}

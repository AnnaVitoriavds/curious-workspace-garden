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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Assistant, type Tool } from "@/components/conecta/assistant";
import { pageHead } from "@/lib/conecta/meta";
const toolSchema = z.enum([
  "Assistente",
  "Price",
  "Briefing",
  "Proposta",
  "Negocia",
  "Analisa",
  "Carreira",
  "Project",
]);
export const Route = createFileRoute("/ia")({
  head: () =>
    pageHead(
      "IA Conecta",
      "Inteligência artificial para precificar, estruturar projetos, negociar e desenvolver sua carreira com decisões humanas.",
    ),
  validateSearch: z.object({ tool: toolSchema.optional() }),
  component: AIPage,
});
function AIPage() {
  const { tool } = Route.useSearch();
  const [selected, setSelected] = useState<Tool>(tool ?? "Assistente");
  const tools = [
    {
      name: "Price" as const,
      desc: "Clareza para valorizar seu trabalho.",
      icon: Calculator,
      tone: "mint",
    },
    {
      name: "Briefing" as const,
      desc: "Uma ideia. Um plano bem definido.",
      icon: FileText,
      tone: "peach",
    },
    {
      name: "Proposta" as const,
      desc: "Seu projeto, apresentado com confiança.",
      icon: FileText,
      tone: "blue",
    },
    {
      name: "Negocia" as const,
      desc: "Conversas que aproximam interesses.",
      icon: MessagesSquare,
      tone: "pink",
    },
    {
      name: "Analisa" as const,
      desc: "Compare propostas com mais contexto.",
      icon: ScanLine,
      tone: "blue",
    },
    {
      name: "Carreira" as const,
      desc: "Seu próximo capítulo profissional.",
      icon: GraduationCap,
      tone: "lavender",
    },
    {
      name: "Project" as const,
      desc: "Planeje etapas e organize entregas.",
      icon: ListTodo,
      tone: "mint",
    },
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} /> INTELIGÊNCIA A FAVOR DO SEU TALENTO
          </div>
          <h1>
            IA Conecta<span className="hello-dot">✦</span>
          </h1>
          <p>Seu objetivo no centro. A inteligência ao seu lado.</p>
        </div>
        <span className="info-chip">
          <span className="status-dot" /> Decisões sempre humanas
        </span>
      </div>
      <div className="ai-tools-grid">
        <Link to="/match" className="ai-tool">
          <span className="tool-icon lavender">
            <HeartHandshake />
          </span>
          <h3>
            Conecta Match <ArrowUpRight size={17} />
          </h3>
          <p>Conheça profissionais da comunidade.</p>
        </Link>
        {tools.map((t) => (
          <Button
            variant="outline"
            key={t.name}
            className={`ai-tool ${selected === t.name ? "selected" : ""}`}
            onClick={() => setSelected(t.name)}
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
          <p>Aguardando volume de contratações reais para gerar indicadores de mercado.</p>
          <span className="muted-chip">Sem dados suficientes</span>
        </div>
      </div>
      <Assistant key={selected} tool={selected} />
      <div className="ai-disclosure">
        <Sparkles size={15} />
        <p>
          Recomendações baseadas no que você informa. Não substituem análise profissional nem
          autorizam contratações. Até 20 consultas por dia.
        </p>
      </div>
    </>
  );
}

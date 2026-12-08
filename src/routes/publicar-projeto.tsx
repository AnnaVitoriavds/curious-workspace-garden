import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileUp,
  LoaderCircle,
  Paperclip,
  Sparkles,
  Trash2,
  Wand2,
  BriefcaseBusiness,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RegionSelect } from "@/components/conecta/region-select";
import { BriefingAssistant } from "@/components/conecta/briefing-assistant";
import { useSession } from "@/components/conecta/session";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/conecta/meta";
import { money } from "@/lib/conecta/pricing";
import { serviceCategories, type ServiceCategory } from "@/lib/conecta/proposals";
import { serviceIntent } from "@/lib/conecta/service-intent";
import {
  budgetModes,
  emptyDraft,
  projectSteps,
  projectWorkModes,
  stepErrors,
  toOpportunityRow,
  urgencyLevels,
  type BudgetMode,
  type ProjectDraft,
} from "@/lib/conecta/project-brief";
import { reviewProject, type ProjectReview } from "@/lib/conecta/briefing.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/publicar-projeto")({
  head: () =>
    pageHead(
      "Publicar projeto",
      "Descreva seu projeto em etapas, com ajuda do Conecta Briefing IA, e receba propostas de profissionais.",
    ),
  validateSearch: z.object({
    tipo: z.enum(["freelancer", "servicos"]).optional(),
    ideia: z.string().max(500).optional(),
  }),
  component: PublishProject,
});

const maxFiles = 10;
const maxBytes = 25 * 1024 * 1024;

function PublishProject() {
  const { user, loading, signIn } = useSession();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const review = useServerFn(reviewProject);
  const [draft, setDraft] = useState<ProjectDraft>(() => emptyDraft(search.tipo ?? "freelancer"));
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [assistant, setAssistant] = useState(!!search.ideia);
  const [uploading, setUploading] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [analysis, setAnalysis] = useState<ProjectReview | null>(null);
  const [approved, setApproved] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof ProjectDraft>(k: K, v: ProjectDraft[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setErrors((e) => {
      const { [k as string]: _, ...rest } = e;
      return rest;
    });
    setApproved(false);
  };

  if (loading) return <LoaderCircle className="animate-spin" />;
  if (!user)
    return (
      <div className="market-empty">
        <h2>Entre para publicar um projeto</h2>
        <p>Publicar, conversar e receber propostas é gratuito.</p>
        <Button onClick={signIn}>Entrar</Button>
      </div>
    );
  if (serviceIntent(user.user_metadata["service_intent"]) !== "hire")
    return (
      <div className="market-empty">
        <h2>Publicar projetos é para quem contrata</h2>
        <p>Prestadores e quem busca emprego mostram seus trabalhos no perfil. Você pode mudar seu objetivo em Meu perfil.</p>
        <Button asChild variant="outline">
          <Link to="/perfil">Ir para Meu perfil</Link>
        </Button>
      </div>
    );

  function goNext() {
    const e = stepErrors(step, draft);
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error("Complete os campos destacados para continuar.");
      return;
    }
    setStep((s) => Math.min(s + 1, projectSteps.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function upload(files: FileList | null) {
    if (!files || !user) return;
    const list = Array.from(files).slice(0, maxFiles - draft.attachments.length);
    if (!list.length) { toast.error(`Você pode anexar até ${maxFiles} arquivos.`); return; }
    setUploading(true);
    const added: ProjectDraft["attachments"] = [];
    for (const f of list) {
      if (f.size > maxBytes) {
        toast.error(`${f.name} passa de 25 MB.`);
        continue;
      }
      const safe = f.name.normalize("NFD").replace(/[^\w.-]+/g, "_").slice(-80);
      const path = `${user.id}/${crypto.randomUUID()}-${safe}`;
      const { error } = await supabase.storage.from("project-files").upload(path, f, { contentType: f.type });
      if (error) toast.error(`Não foi possível enviar ${f.name}. Verifique o tipo do arquivo.`);
      else added.push({ path, name: f.name.slice(0, 200), type: f.type, size: f.size });
    }
    setDraft((d) => ({ ...d, attachments: [...d.attachments, ...added] }));
    setUploading(false);
  }

  async function removeFile(path: string) {
    await supabase.storage.from("project-files").remove([path]);
    setDraft((d) => ({ ...d, attachments: d.attachments.filter((a) => a.path !== path) }));
  }

  function projectText() {
    const cat = serviceCategories.find((c) => c.key === draft.service_category)?.label ?? "";
    const budget =
      draft.budget_mode === "fixed"
        ? money(draft.budget)
        : draft.budget_mode === "range"
          ? `${money(draft.budget_min ?? 0)} a ${money(draft.budget_max ?? 0)}`
          : (budgetModes.find((b) => b.key === draft.budget_mode)?.label ?? "");
    return [
      `Nome: ${draft.title}`,
      `Tipo: ${draft.category === "servicos" ? "Serviço" : "Projeto freelancer"} · Categoria: ${cat} ${draft.subcategory}`,
      `Área: ${draft.area}`,
      `Objetivo: ${draft.objective}`,
      `Descrição: ${draft.description}`,
      `Problema: ${draft.problem}`,
      `Resultado esperado: ${draft.expected_result}`,
      `Habilidades: ${draft.skills}`,
      `Experiência: ${draft.experience}`,
      `Ferramentas: ${draft.tools}`,
      `Responsabilidades: ${draft.responsibilities}`,
      `Materiais: ${draft.materials}`,
      `Referências: ${draft.references}`,
      `Entregáveis: ${draft.deliverables}`,
      `Critérios de aprovação: ${draft.acceptance_criteria}`,
      `Orçamento: ${budget}`,
      `Início: ${draft.start_date || "não informado"} · Conclusão: ${draft.deadline_date || "não informado"} · Urgência: ${draft.urgency}`,
      `Modalidade: ${draft.work_mode} · Local: ${draft.location} · Entregas por etapas: ${draft.staged_delivery ? "sim" : "não"}`,
      `Reuniões: ${draft.meetings}`,
      `Anexos: ${draft.attachments.length}`,
    ].join("\n");
  }

  async function runReview() {
    setReviewing(true);
    try {
      setAnalysis(await review({ data: { project: projectText().slice(0, 30000) } }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "A revisão não foi concluída.");
    } finally {
      setReviewing(false);
    }
  }

  async function publish() {
    if (!user) return;
    for (let i = 0; i < 4; i++) {
      const e = stepErrors(i, draft);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(i);
        { toast.error("Há campos pendentes nesta etapa."); return; }
      }
    }
    setBusy(true);
    const row = toOpportunityRow(draft);
    const { error } = await supabase.from("opportunities").insert({ ...row, owner_id: user.id });
    setBusy(false);
    if (error) {
      toast.error(
        error.message.startsWith("Para sua segurança") || error.message.startsWith("Complete")
          ? error.message
          : "Não foi possível publicar o projeto.",
      );
      return;
    }
    void qc.invalidateQueries({ queryKey: ["public-marketplace"] });
    toast.success("Projeto publicado. Agora é só aguardar as propostas.");
    void navigate({ to: "/oportunidades", search: { categoria: row.category } });
  }

  const err = (k: string) => (errors[k] ? <span className="field-error">{errors[k]}</span> : null);
  const area = (k: keyof ProjectDraft, label: string, opts: { max?: number; required?: boolean; hint?: string } = {}) => (
    <label className="field-label">
      {label}
      {opts.required && <span className="text-destructive"> *</span>}
      <textarea
        className="field min-h-20"
        maxLength={opts.max ?? 1500}
        value={String(draft[k] ?? "")}
        placeholder={opts.hint}
        onChange={(e) => set(k, e.target.value as never)}
      />
      {err(k)}
    </label>
  );
  const input = (k: keyof ProjectDraft, label: string, opts: { max?: number; required?: boolean; hint?: string } = {}) => (
    <label className="field-label">
      {label}
      {opts.required && <span className="text-destructive"> *</span>}
      <input
        className="field"
        maxLength={opts.max ?? 160}
        value={String(draft[k] ?? "")}
        placeholder={opts.hint}
        onChange={(e) => set(k, e.target.value as never)}
      />
      {err(k)}
    </label>
  );

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <BriefcaseBusiness size={14} /> PUBLICAÇÃO GRATUITA
          </div>
          <h1>Publicar projeto</h1>
          <p>Quanto mais claro o projeto, melhores as propostas. Publicar e negociar é gratuito.</p>
        </div>
        <Button variant="outline" onClick={() => setAssistant(true)}>
          <Sparkles /> Conecta Briefing IA
        </Button>
      </div>

      <ol className="wizard-steps" aria-label="Etapas">
        {projectSteps.map((s, i) => (
          <li key={s.key} className={i === step ? "current" : i < step ? "done" : ""}>
            <button type="button" onClick={() => i < step && setStep(i)} disabled={i > step}>
              <span>{i < step ? <Check size={14} /> : i + 1}</span>
              {s.label}
            </button>
          </li>
        ))}
      </ol>

      <section className="wizard-card">
        <h2>
          Etapa {step + 1} — {projectSteps[step]?.label}
        </h2>

        {step === 0 && (
          <>
            {step === 0 && !draft.title && (
              <button type="button" className="briefing-cta" onClick={() => setAssistant(true)}>
                <Wand2 />
                <span>
                  <strong>Não sabe explicar tecnicamente o serviço?</strong>
                  Converse com a Conecta Briefing IA e ela preenche o formulário para você revisar.
                </span>
              </button>
            )}
            <div className="field-grid">
              <label className="field-label">
                Tipo
                <select
                  className="field"
                  value={draft.category}
                  onChange={(e) => set("category", e.target.value === "servicos" ? "servicos" : "freelancer")}
                >
                  <option value="freelancer">Projeto freelancer</option>
                  <option value="servicos">Serviço</option>
                </select>
              </label>
              <label className="field-label">
                Categoria<span className="text-destructive"> *</span>
                <select
                  className="field"
                  value={draft.service_category}
                  onChange={(e) => set("service_category", e.target.value as ServiceCategory)}
                >
                  <option value="">Escolha a categoria</option>
                  {serviceCategories.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
                {err("service_category")}
              </label>
            </div>
            {input("title", "Nome do projeto", { required: true, hint: "Ex.: Site para clínica odontológica" })}
            <div className="field-grid">
              {input("subcategory", "Subcategoria", { max: 120, hint: "Ex.: Site institucional" })}
              {input("area", "Área profissional", { required: true, hint: "Ex.: Desenvolvimento web" })}
            </div>
            {area("objective", "Objetivo principal", { required: true, max: 600 })}
            {area("description", "Descrição detalhada", { required: true, max: 4000, hint: "O que precisa ser feito, para quem e em que contexto." })}
            {area("problem", "Problema que deseja resolver", { required: true })}
            {area("expected_result", "Resultado esperado", { required: true })}
          </>
        )}

        {step === 1 && (
          <>
            {input("skills", "Habilidades necessárias (separadas por vírgula)", { required: true, max: 2000 })}
            <div className="field-grid">
              {input("experience", "Experiência desejada", { max: 300, hint: "Ex.: 2 anos com lojas virtuais" })}
              {input("tools", "Tecnologias ou ferramentas", { max: 1000 })}
            </div>
            {area("responsibilities", "Responsabilidades do profissional", { max: 2000 })}
            {area("materials", "Materiais necessários", { hint: "O que você fornece e o que o profissional precisa providenciar." })}
            {area("references", "Referências", { hint: "Descreva exemplos que você gosta. Arquivos entram na etapa 5." })}
            {area("deliverables", "Entregáveis obrigatórios", { required: true, max: 3000 })}
            {area("acceptance_criteria", "Critérios de aprovação", { required: true, max: 3000, hint: "Como você vai saber que o trabalho foi bem feito?" })}
          </>
        )}

        {step === 2 && (
          <>
            <div className="choice-grid" role="radiogroup" aria-label="Orçamento">
              {budgetModes.map((b) => (
                <button
                  key={b.key}
                  type="button"
                  role="radio"
                  aria-checked={draft.budget_mode === b.key}
                  className={`choice-card ${draft.budget_mode === b.key ? "selected" : ""}`}
                  onClick={() => set("budget_mode", b.key as BudgetMode)}
                >
                  {b.label}
                </button>
              ))}
            </div>
            {err("budget_mode")}
            {draft.budget_mode === "fixed" && (
              <label className="field-label">
                Valor do orçamento (R$)
                <input type="number" min="0" className="field" value={draft.budget || ""} onChange={(e) => set("budget", Number(e.target.value))} />
                {err("budget")}
              </label>
            )}
            {draft.budget_mode === "range" && (
              <div className="field-grid">
                <label className="field-label">
                  Valor mínimo (R$)
                  <input type="number" min="0" className="field" value={draft.budget_min ?? ""} onChange={(e) => set("budget_min", e.target.value === "" ? null : Number(e.target.value))} />
                  {err("budget_min")}
                </label>
                <label className="field-label">
                  Valor máximo (R$)
                  <input type="number" min="0" className="field" value={draft.budget_max ?? ""} onChange={(e) => set("budget_max", e.target.value === "" ? null : Number(e.target.value))} />
                  {err("budget_max")}
                </label>
              </div>
            )}
            {draft.budget_mode === "ai_help" && (
              <p className="wizard-note">
                Na etapa 6, a revisão inteligente comenta se o escopo pede mais ou menos esforço. Ela
                não define preços: os profissionais enviam propostas com valores e você decide.
              </p>
            )}
            <p className="wizard-note">
              Publicar e receber propostas é gratuito. A taxa de intermediação só aparece quando você
              fecha uma contratação, e é mostrada antes da sua confirmação.
            </p>
          </>
        )}

        {step === 3 && (
          <>
            <div className="field-grid">
              <label className="field-label">
                Data prevista de início
                <input type="date" className="field" value={draft.start_date} onChange={(e) => set("start_date", e.target.value)} />
              </label>
              <label className="field-label">
                Prazo de conclusão
                <input type="date" className="field" value={draft.deadline_date} onChange={(e) => set("deadline_date", e.target.value)} />
                {err("deadline_date")}
              </label>
            </div>
            <div className="field-grid">
              <label className="field-label">
                Nível de urgência
                <select className="field" value={draft.urgency} onChange={(e) => set("urgency", e.target.value as ProjectDraft["urgency"])}>
                  {urgencyLevels.map((u) => (
                    <option key={u.key} value={u.key}>{u.label}</option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Modalidade
                <select
                  className="field"
                  value={draft.work_mode}
                  onChange={(e) => {
                    const v = e.target.value as ProjectDraft["work_mode"];
                    set("work_mode", v);
                    if (v === "remoto") set("location", "Remoto");
                  }}
                >
                  {projectWorkModes.map((w) => (
                    <option key={w.key} value={w.key}>{w.label}</option>
                  ))}
                </select>
              </label>
            </div>
            {draft.work_mode !== "remoto" && (
              <label className="field-label">
                Cidade do serviço
                <RegionSelect value={draft.location === "Remoto" ? "" : draft.location} onChange={(v) => set("location", v)} allowRemote={false} emptyLabel="Escolha a cidade" />
                {err("location")}
              </label>
            )}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={draft.staged_delivery} onChange={(e) => set("staged_delivery", e.target.checked)} />
              Aceito entregas por etapas
            </label>
            {input("meetings", "Disponibilidade para reuniões", { max: 300, hint: "Ex.: Terças à tarde, por vídeo dentro da plataforma" })}
          </>
        )}

        {step === 4 && (
          <>
            <p className="wizard-note">
              Fotografias, vídeos, documentos, briefings, imagens de referência, arquivos técnicos e
              modelos. Até {maxFiles} arquivos de 25 MB. Os arquivos ficam protegidos e só pessoas
              conectadas à plataforma veem os anexos de projetos publicados. Não inclua contatos nos
              arquivos.
            </p>
            <label className="upload-drop">
              {uploading ? <LoaderCircle className="animate-spin" /> : <FileUp />}
              <span>{uploading ? "Enviando…" : "Escolher arquivos"}</span>
              <input
                type="file"
                multiple
                className="sr-only"
                disabled={uploading || draft.attachments.length >= maxFiles}
                accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip"
                onChange={(e) => {
                  void upload(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
            {draft.attachments.length > 0 && (
              <ul className="attachment-list">
                {draft.attachments.map((a) => (
                  <li key={a.path}>
                    <Paperclip size={15} />
                    <span className="min-w-0 truncate">{a.name}</span>
                    <small>{(a.size / 1024 / 1024).toFixed(1)} MB</small>
                    <Button variant="ghost" size="icon" aria-label={`Remover ${a.name}`} onClick={() => void removeFile(a.path)}>
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {step === 5 && (
          <>
            <p className="wizard-note">
              A revisão inteligente aponta o que falta, riscos e entregáveis para formalizar. Ela só
              sugere: você decide o que mudar e aprova a versão final. Usa 1 consulta diária à IA.
            </p>
            {!analysis ? (
              <Button onClick={() => void runReview()} disabled={reviewing}>
                {reviewing ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
                {reviewing ? "Analisando o projeto…" : "Revisar projeto com a IA"}
              </Button>
            ) : (
              <div className="review-report">
                <div className={`review-badge ${analysis.detail_level}`}>
                  {analysis.detail_level === "suficiente" ? "Descrição suficientemente detalhada" : "A descrição precisa de mais detalhes"}
                </div>
                <p>{analysis.summary}</p>
                <ReviewList title="Requisitos ausentes" items={analysis.missing_requirements} />
                <div className="review-pair">
                  <div><h4>Prazo</h4><p>{analysis.deadline_assessment}</p></div>
                  <div><h4>Orçamento</h4><p>{analysis.budget_assessment}</p></div>
                </div>
                <ReviewList title="Habilidades recomendadas" items={analysis.recommended_skills} />
                <ReviewList title="Riscos a esclarecer" items={analysis.risks} />
                <ReviewList title="Entregáveis para formalizar" items={analysis.deliverables_to_formalize} />
                <ReviewList title="Sugestões de melhoria" items={analysis.suggestions} />
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => setStep(0)}>
                    <ArrowLeft /> Editar o projeto
                  </Button>
                  <Button variant="ghost" onClick={() => void runReview()} disabled={reviewing}>
                    Revisar novamente
                  </Button>
                </div>
              </div>
            )}
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={approved} onChange={(e) => setApproved(e.target.checked)} />
              Revisei as informações e aprovo esta versão do projeto para publicação.
            </label>
          </>
        )}

        <div className="wizard-actions">
          {step > 0 && (
            <Button variant="outline" onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft /> Voltar
            </Button>
          )}
          {step < projectSteps.length - 1 ? (
            <Button onClick={goNext} disabled={uploading}>
              Continuar <ArrowRight />
            </Button>
          ) : (
            <Button onClick={() => void publish()} disabled={!approved || busy}>
              {busy ? <LoaderCircle className="animate-spin" /> : <Check />}
              {busy ? "Publicando…" : "Publicar projeto"}
            </Button>
          )}
        </div>
      </section>

      <BriefingAssistant
        open={assistant}
        onOpenChange={setAssistant}
        initialText={search.ideia ?? ""}
        onUse={(r) => {
          const b = r.brief;
          const cat = serviceCategories.find((c) => c.key === r.service_category)?.key;
          setDraft((d) => ({
            ...d,
            title: b.title || d.title,
            service_category: cat ?? d.service_category,
            area: b.area || d.area,
            objective: b.objective || d.objective,
            description: b.description || d.description,
            problem: b.problem || d.problem,
            expected_result: b.expected_result || d.expected_result,
            skills: b.skills || d.skills,
            tools: b.tools || d.tools,
            responsibilities: b.responsibilities || d.responsibilities,
            materials: b.materials || d.materials,
            deliverables: b.deliverables || d.deliverables,
            acceptance_criteria: b.acceptance_criteria || d.acceptance_criteria,
            meetings: d.meetings,
          }));
          setErrors({});
          setStep(0);
          toast.success("Briefing aplicado. Revise cada etapa antes de publicar.");
        }}
      />
    </>
  );
}

function ReviewList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h4>{title}</h4>
      <ul>
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

import { BrandMark } from "@/components/conecta/brand-mark";
import { useStaff } from "@/components/conecta/use-staff";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Eye,
  EyeOff,
  GraduationCap,
  Handshake,
  HeartHandshake,
  Loader2,
  MailCheck,
  ShieldCheck,
  Sparkles,
  BadgeCheck,
  Gift,
  Building2,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/components/conecta/session";
import { pageHead } from "@/lib/conecta/meta";
import {
  loginDestination,
  serviceIntent,
  allIntents,
  signupDestination,
  type ServiceIntent,
} from "@/lib/conecta/service-intent";
import {
  authErrorMessage,
  crossFieldIssues,
  experienceLevels,
  hirerSignup,
  jobSignup,
  loginSchema,
  providerSignup,
  splitSkills,
  workModes,
} from "@/lib/conecta/auth-forms";
import { setRememberChoice } from "@/lib/conecta/remember";
import workspace from "@/assets/conecta-workspace.jpg.asset.json";

export const Route = createFileRoute("/entrar")({
  head: () =>
    pageHead("Entrar", "Entre ou crie sua conta gratuita na CONECTA IA com e-mail e senha."),
  validateSearch: z.object({
    perfil: z.enum(["provide", "hire", "job", "company"]).optional(),
    modo: z.enum(["login", "cadastro", "recuperar"]).optional(),
    boas_vindas: z.coerce.boolean().optional(),
  }),
  component: AccessPage,
});

const profiles: {
  key: ServiceIntent;
  title: string;
  text: string;
  icon: typeof BriefcaseBusiness;
  tone: string;
  welcome: string;
}[] = [
  {
    key: "provide",
    title: "Quero oferecer meus serviços",
    text: "Encontre projetos, ofereça seus serviços, conquiste clientes e desenvolva suas habilidades gratuitamente.",
    icon: BriefcaseBusiness,
    tone: "lavender",
    welcome:
      "Seu talento merece oportunidades. Cadastre-se gratuitamente e comece a conquistar novos clientes.",
  },
  {
    key: "hire",
    title: "Quero contratar profissionais",
    text: "Encontre profissionais qualificados, publique projetos e contrate serviços com segurança.",
    icon: Handshake,
    tone: "mint",
    welcome: "Encontre o profissional certo para transformar suas ideias em realidade.",
  },
  {
    key: "job",
    title: "Estou procurando emprego",
    text: "Encontre vagas, crie seu currículo com inteligência artificial e conquiste novas oportunidades gratuitamente.",
    icon: GraduationCap,
    tone: "blue",
    welcome:
      "Sua próxima oportunidade começa aqui. Encontre vagas, desenvolva suas habilidades e cresça profissionalmente sem pagar nada.",
  },
  {
    key: "company",
    title: "Represento uma empresa",
    text: "Cadastre sua empresa, informe seu segmento e conecte-se com os melhores talentos da região.",
    icon: Building2,
    tone: "gold",
    welcome:
      "Potencialize sua marca empregadora e encontre talentos qualificados para sua corporação.",
  },
];

function AccessPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user, loading } = useSession();
  const modo = search.modo ?? "login";
  const go = (next: { perfil?: ServiceIntent; modo?: "login" | "cadastro" | "recuperar" }) =>
    void navigate({ to: "/entrar", search: next });

  const staff = useStaff();
  useEffect(() => {
    if (loading || !user || staff.isLoading) return;
    if (staff.data) {
      void navigate({ to: "/admin", replace: true });
      return;
    }
    const intent = serviceIntent(user.user_metadata["service_intent"]);
    if (!intent) return;
    void navigate({
      ...(search.boas_vindas ? signupDestination(intent) : loginDestination(intent)),
      replace: true,
    });
  }, [user, loading, staff.isLoading, staff.data, search.boas_vindas, navigate]);

  return (
    <div className="auth-page">
      <aside className="auth-aside cx-auth-visual">
        <Link to="/" className="brand">
          <BrandMark />
          <span>
            Conecta <b>IA</b>
          </span>
        </Link>
        <div className="cx-auth-stage" aria-hidden>
          <div className="cx-auth-orbit">
            <span />
            <span />
            <span />
          </div>
          <img src={workspace.url} alt="" className="cx-auth-photo" />
          <div className="cx-float one">
            <HeartHandshake size={16} />
            <span>
              <strong>Match por região e serviço</strong>
              <small>DF e Entorno</small>
            </span>
          </div>
          <div className="cx-float two">
            <BadgeCheck size={16} />
            <span>
              <strong>Proposta clara</strong>
              <small>Valor, prazo e entregas</small>
            </span>
          </div>
          <div className="cx-float three">
            <ShieldCheck size={16} />
            <span>
              <strong>Contrato aceito pelas duas partes</strong>
              <small>Tudo dentro da plataforma</small>
            </span>
          </div>
        </div>
        <div>
          <h2>O futuro do trabalho começa com a conexão certa.</h2>
          <ul>
            {[
              { icon: Gift, t: "Gratuito para profissionais e candidatos" },
              { icon: Sparkles, t: "Inteligência artificial em cada etapa" },
              { icon: ShieldCheck, t: "Negociações protegidas" },
            ].map((d) => (
              <li key={d.t}>
                <span>
                  <d.icon size={16} />
                </span>
                {d.t}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <section className="auth-main">
        <Link to="/" className="cx-auth-mobile-brand">
          <BrandMark size={30} />
          <span>
            Conecta <b>IA</b>
          </span>
        </Link>
        <div className="auth-panel" key={`${modo}`}>
          {modo === "recuperar" ? (
            <Recover onBack={() => go({ modo: "login" })} />
          ) : modo === "login" ? (
            <Login
              onSignup={() => go({ modo: "cadastro" })}
              onRecover={() => go({ modo: "recuperar" })}
            />
          ) : (
            <MultiSignup
              onLogin={() => go({ modo: "login" })}
            />
          )}
        </div>
      </section>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <label className="field-label">
      {label}
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

function PasswordInput({
  value,
  onChange,
  autoComplete,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  label: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <span className="password-field">
      <input
        className="field"
        type={show ? "text" : "password"}
        value={value}
        autoComplete={autoComplete}
        aria-label={label}
        maxLength={72}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        aria-label={show ? "Ocultar senha" : "Mostrar senha"}
        onClick={() => setShow((v) => !v)}
      >
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </span>
  );
}

function issues(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of error.issues) {
    const k = String(i.path[0] ?? "form");
    out[k] ??= i.message;
  }
  return out;
}

function Login({ onSignup, onRecover }: { onSignup: () => void; onRecover: () => void }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) return setErrors(issues(parsed.error));
    setErrors({});
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setBusy(false);
    if (error) return setErrors({ form: authErrorMessage(error) });
    setRememberChoice(remember);
    toast.success("Bom ter você de volta.");
  }
  return (
    <form onSubmit={submit} noValidate>
      <h1>Entrar na CONECTA IA</h1>
      <p className="auth-sub">Use o e-mail e a senha da sua conta.</p>
      <div className="grid gap-3">
        <Field label="E-mail" error={errors["email"]}>
          <input
            className="field"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />
        </Field>
        <Field label="Senha" error={errors["password"]}>
          <PasswordInput
            label="Senha"
            autoComplete="current-password"
            value={form.password}
            onChange={(v) => setForm((f) => ({ ...f, password: v }))}
          />
        </Field>
        <div className="flex items-center justify-between gap-3 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Lembrar de mim
          </label>
          <button type="button" className="auth-link" onClick={onRecover}>
            Esqueci minha senha
          </button>
        </div>
        {errors["form"] && (
          <p className="form-error" role="alert">
            {errors["form"]}
          </p>
        )}
        <Button type="submit" className="h-11" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          {busy ? "Entrando…" : "Entrar"}
        </Button>
      </div>
      <p className="auth-switch">
        Ainda não possui uma conta?{" "}
        <button type="button" onClick={onSignup}>
          Cadastre-se
        </button>
      </p>
    </form>
  );
}

function Recover({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = loginSchema.shape.email.safeParse(email);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "E-mail inválido.");
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });
    setBusy(false);
    if (error) return setError(authErrorMessage(error));
    setSent(true);
  }
  return sent ? (
    <div className="auth-done">
      <MailCheck size={36} />
      <h1>Verifique seu e-mail</h1>
      <p className="auth-sub">
        Se houver uma conta com este endereço, você receberá um link para criar uma nova senha.
      </p>
      <Button variant="outline" onClick={onBack}>
        Voltar para o login
      </Button>
    </div>
  ) : (
    <form onSubmit={submit} noValidate>
      <button type="button" className="auth-back" onClick={onBack}>
        <ArrowLeft size={16} /> Voltar
      </button>
      <h1>Recuperar senha</h1>
      <p className="auth-sub">Enviaremos um link seguro para você criar uma nova senha.</p>
      <div className="grid gap-3">
        <Field label="E-mail" error={error}>
          <input
            className="field"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Button type="submit" className="h-11" disabled={busy}>
          {busy ? "Enviando…" : "Enviar link"}
        </Button>
      </div>
    </form>
  );
}

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  city: "",
  state: "",
  area: "",
  skills: "",
  experience: "",
  workMode: "",
  hirerType: "pf",
  company: "",
  segment: "",
  needs: "",
  budget: "",
  deadline: "",
  targetCargo: "",
  salaryExpectation: "",
  resume: "",
  education: "",
  password: "",
  confirm: "",
  terms: false,
};

function MultiSignup({ onLogin }: { onLogin: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedIntents, setSelectedIntents] = useState<ServiceIntent[]>(["provide"]);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const set = (k: keyof typeof emptyForm) => (v: string | boolean) =>
    setForm((f) => ({ ...f, [k]: v }));

  // Determine if specific questionaries are required
  const isProvider = selectedIntents.includes("provide");
  const isHirer = selectedIntents.includes("hire");
  const isJob = selectedIntents.includes("job");
  const isCompany = selectedIntents.includes("company");

  const totalSteps = 3;
  const progressPercent = Math.round((step / totalSteps) * 100);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);

    // Validate basic credentials
    if (!form.email || !form.password || form.password !== form.confirm) {
      setBusy(false);
      setErrors({ confirm: "Verifique o e-mail e as senhas." });
      return;
    }

    const primaryIntent = selectedIntents[0] ?? "provide";
    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo: `${window.location.origin}/entrar?boas_vindas=true`,
        data: {
          full_name: form.name,
          service_intent: primaryIntent,
          service_intents: selectedIntents,
          phone: form.phone,
          city: form.city,
          state: form.state,
          area: form.area || form.segment || form.targetCargo,
          skills: isProvider ? splitSkills(form.skills) : [],
          experience_level: form.experience,
          work_mode: form.workMode,
          hirer_type: isHirer ? form.hirerType : null,
          company_name: isCompany || (isHirer && form.hirerType === "pj") ? form.company : "",
          segment: form.segment,
          needs: form.needs,
          budget: form.budget,
          deadline: form.deadline,
          salary_expectation: form.salaryExpectation,
          resume: form.resume,
          education: form.education,
          terms_accepted: true,
        },
      },
    });
    setBusy(false);
    if (error) return setErrors({ form: authErrorMessage(error) });
    if (data.user && data.user.identities?.length === 0)
      return setErrors({ form: authErrorMessage({ code: "user_already_exists" }) });
    setSentTo(form.email);
  }

  if (sentTo)
    return (
      <div className="auth-done">
        <MailCheck size={36} />
        <h1>Confirme seu e-mail</h1>
        <p className="auth-sub">
          Enviamos um link para <strong>{sentTo}</strong>. Abra-o para ativar sua conta e entrar.
        </p>
        <Button variant="outline" onClick={onLogin}>
          Ir para o login
        </Button>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Etapa {step} de {totalSteps}
        </span>
        <span className="text-xs font-bold text-primary">{progressPercent}% concluído</span>
      </div>
      <div className="w-full bg-muted rounded-full h-2 overflow-hidden mb-4">
        <div
          className="bg-primary h-full transition-all duration-500 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {step === 1 && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <span className="auth-kicker">SUA HISTÓRIA TEM VALOR</span>
          <h1>O que você busca na CONECTA IA?</h1>
          <p className="auth-sub">Selecione uma ou mais modalidades. Você poderá alternar ou adicionar outras depois.</p>
          
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                key: "provide" as const,
                title: "Quero oferecer meus serviços",
                text: "Encontre projetos e conquiste clientes.",
                icon: BriefcaseBusiness,
                tone: "lavender",
              },
              {
                key: "hire" as const,
                title: "Quero contratar profissionais",
                text: "Encontre especialistas e publique projetos.",
                icon: Handshake,
                tone: "mint",
              },
              {
                key: "job" as const,
                title: "Estou procurando emprego",
                text: "Vagas e currículo com inteligência artificial.",
                icon: GraduationCap,
                tone: "blue",
              },
              {
                key: "company" as const,
                title: "Represento uma empresa",
                text: "Segmento e necessidades de contratação.",
                icon: Building2,
                tone: "gold",
              },
            ].map((p) => {
              const active = selectedIntents.includes(p.key);
              return (
                <button
                  type="button"
                  key={p.key}
                  className={`auth-choice text-left transition-all duration-300 transform hover:scale-[1.02] ${active ? "border-primary ring-2 ring-primary/20 bg-primary/5" : ""}`}
                  onClick={() => {
                    if (active) {
                      if (selectedIntents.length > 1) {
                        setSelectedIntents(selectedIntents.filter((k) => k !== p.key));
                      }
                    } else {
                      setSelectedIntents([...selectedIntents, p.key]);
                    }
                  }}
                >
                  <span className={`tool-icon ${p.tone}`}>
                    <p.icon />
                  </span>
                  <span className="min-w-0">
                    <strong>{p.title}</strong>
                    <span>{p.text}</span>
                  </span>
                  {active && <CheckCircle2 size={18} className="text-primary shrink-0 ml-auto" />}
                </button>
              );
            })}
          </div>

          <div className="flex justify-end pt-4">
            <Button type="button" onClick={() => set(2)("") || setStep(2)}>
              Avançar <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <span className="auth-kicker">DADOS PESSOAIS & LOCAIS</span>
          <h1>Identificação e Acesso</h1>
          <p className="auth-sub">Informe seus dados básicos para criarmos sua conta segura.</p>

          <Field label="Nome completo" error={errors["name"]}>
            <input
              className="field"
              autoComplete="name"
              maxLength={100}
              value={form.name}
              onChange={(e) => set("name")(e.target.value)}
            />
          </Field>

          <div className="field-grid">
            <Field label="E-mail" error={errors["email"]}>
              <input
                className="field"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => set("email")(e.target.value)}
              />
            </Field>
            <Field label="Telefone" error={errors["phone"]}>
              <input
                className="field"
                type="tel"
                autoComplete="tel"
                placeholder="(61) 99999-0000"
                value={form.phone}
                onChange={(e) => set("phone")(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
            <Field label="Cidade" error={errors["city"]}>
              <input
                className="field"
                autoComplete="address-level2"
                maxLength={120}
                value={form.city}
                onChange={(e) => set("city")(e.target.value)}
              />
            </Field>
            <Field label="Estado" error={errors["state"]}>
              <input
                className="field"
                autoComplete="address-level1"
                maxLength={2}
                placeholder="DF"
                value={form.state}
                onChange={(e) => set("state")(e.target.value)}
              />
            </Field>
          </div>

          <div className="field-grid">
            <Field label="Senha" error={errors["password"]}>
              <PasswordInput
                label="Senha"
                autoComplete="new-password"
                value={form.password}
                onChange={set("password")}
              />
            </Field>
            <Field label="Confirmar senha" error={errors["confirm"]}>
              <PasswordInput
                label="Confirmar senha"
                autoComplete="new-password"
                value={form.confirm}
                onChange={set("confirm")}
              />
            </Field>
          </div>

          <div className="flex justify-between pt-4">
            <Button type="button" variant="outline" onClick={() => setStep(1)}>
              <ArrowLeft size={16} /> Voltar
            </Button>
            <Button type="button" onClick={() => setStep(3)}>
              Avançar <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <span className="auth-kicker">QUESTIONÁRIO ESPECÍFICO</span>
          <h1>Detalhes da sua Atuação</h1>
          <p className="auth-sub">Perguntas personalizadas para as modalidades selecionadas.</p>

          {isProvider && (
            <div className="space-y-3 p-4 rounded-xl border border-border bg-muted/30">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <BriefcaseBusiness size={16} className="text-primary" /> Perfil Profissional
              </h3>
              <Field label="Profissão / Área de atuação">
                <input
                  className="field"
                  placeholder="Ex: Desenvolvedor Fullstack / Designer"
                  value={form.area}
                  onChange={(e) => set("area")(e.target.value)}
                />
              </Field>
              <Field label="Habilidades (separadas por vírgula)">
                <input
                  className="field"
                  placeholder="React, Node.js, UI/UX, Figma"
                  value={form.skills}
                  onChange={(e) => set("skills")(e.target.value)}
                />
              </Field>
              <div className="field-grid">
                <Field label="Experiência">
                  <select
                    className="field"
                    value={form.experience}
                    onChange={(e) => set("experience")(e.target.value)}
                  >
                    <option value="">Selecione</option>
                    {experienceLevels.map((l) => (
                      <option key={l.key} value={l.key}>{l.label}</option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>
          )}

          {isHirer && (
            <div className="space-y-3 p-4 rounded-xl border border-border bg-muted/30">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Handshake size={16} className="text-primary" /> Perfil Contratante
              </h3>
              <div className="segmented mb-2" role="group">
                {[
                  { k: "pf", l: "Pessoa física" },
                  { k: "pj", l: "Pessoa jurídica" },
                ].map((o) => (
                  <Button
                    key={o.k}
                    type="button"
                    variant="ghost"
                    className={form.hirerType === o.k ? "selected" : ""}
                    onClick={() => set("hirerType")(o.k)}
                  >
                    {o.l}
                  </Button>
                ))}
              </div>
              <Field label="Necessidades de contratação">
                <input
                  className="field"
                  placeholder="O que você costuma contratar?"
                  value={form.needs}
                  onChange={(e) => set("needs")(e.target.value)}
                />
              </Field>
              <div className="field-grid">
                <Field label="Orçamento médio">
                  <input
                    className="field"
                    placeholder="Ex: R$ 5.000"
                    value={form.budget}
                    onChange={(e) => set("budget")(e.target.value)}
                  />
                </Field>
                <Field label="Prazo estimado">
                  <input
                    className="field"
                    placeholder="Ex: 30 dias"
                    value={form.deadline}
                    onChange={(e) => set("deadline")(e.target.value)}
                  />
                </Field>
              </div>
            </div>
          )}

          {isJob && (
            <div className="space-y-3 p-4 rounded-xl border border-border bg-muted/30">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <GraduationCap size={16} className="text-primary" /> Perfil Candidato
              </h3>
              <Field label="Cargo desejado">
                <input
                  className="field"
                  placeholder="Ex: Analista de Dados Pleno"
                  value={form.targetCargo}
                  onChange={(e) => set("targetCargo")(e.target.value)}
                />
              </Field>
              <Field label="Formação acadêmica">
                <input
                  className="field"
                  placeholder="Ex: Ciência da Computação - UnB"
                  value={form.education}
                  onChange={(e) => set("education")(e.target.value)}
                />
              </Field>
              <Field label="Pretensão salarial">
                <input
                  className="field"
                  placeholder="Ex: R$ 6.000 / mês"
                  value={form.salaryExpectation}
                  onChange={(e) => set("salaryExpectation")(e.target.value)}
                />
              </Field>
            </div>
          )}

          {isCompany && (
            <div className="space-y-3 p-4 rounded-xl border border-border bg-muted/30">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Building2 size={16} className="text-primary" /> Perfil Empresa
              </h3>
              <Field label="Nome da empresa">
                <input
                  className="field"
                  placeholder="Razão social ou Nome Fantasia"
                  value={form.company}
                  onChange={(e) => set("company")(e.target.value)}
                />
              </Field>
              <Field label="Segmento de atuação">
                <input
                  className="field"
                  placeholder="Ex: Tecnologia, Varejo, Consultoria"
                  value={form.segment}
                  onChange={(e) => set("segment")(e.target.value)}
                />
              </Field>
            </div>
          )}

          <label className="flex items-start gap-2 text-sm pt-2">
            <input
              type="checkbox"
              className="mt-1"
              checked={form.terms}
              onChange={(e) => set("terms")(e.target.checked)}
            />
            <span>Li e aceito os termos de uso e a política de privacidade.</span>
          </label>
          {errors["form"] && (
            <p className="form-error" role="alert">
              {errors["form"]}
            </p>
          )}

          <div className="flex justify-between pt-4">
            <Button type="button" variant="outline" onClick={() => setStep(2)}>
              <ArrowLeft size={16} /> Voltar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : null}
              {busy ? "Criando conta…" : "Finalizar cadastro"}
            </Button>
          </div>
        </div>
      )}

      <p className="auth-switch">
        Já tem uma conta?{" "}
        <button type="button" onClick={onLogin}>
          Entrar
        </button>
      </p>
    </form>
  );
}

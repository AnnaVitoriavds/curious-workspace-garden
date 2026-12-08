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
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/components/conecta/session";
import { pageHead } from "@/lib/conecta/meta";
import {
  loginDestination,
  serviceIntent,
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
    perfil: z.enum(["provide", "hire", "job"]).optional(),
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
    key: "job",
    title: "Quero encontrar um emprego",
    text: "Encontre vagas, crie seu currículo com inteligência artificial e conquiste novas oportunidades gratuitamente.",
    icon: GraduationCap,
    tone: "blue",
    welcome:
      "Sua próxima oportunidade começa aqui. Encontre vagas, desenvolva suas habilidades e cresça profissionalmente sem pagar nada.",
  },
  {
    key: "hire",
    title: "Quero contratar profissionais",
    text: "Encontre profissionais qualificados, publique projetos e contrate serviços com segurança.",
    icon: Handshake,
    tone: "mint",
    welcome: "Encontre o profissional certo para transformar suas ideias em realidade.",
  },
];

function AccessPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user, loading } = useSession();
  const perfil = search.perfil ?? null;
  const modo = search.modo ?? (perfil ? "cadastro" : "login");
  const go = (next: { perfil?: ServiceIntent; modo?: "login" | "cadastro" | "recuperar" }) =>
    void navigate({ to: "/entrar", search: next });

  const staff = useStaff();
  useEffect(() => {
    if (loading || !user || staff.isLoading) return;
    if (staff.data) {
      // Staff go straight to the command center, which asks for the second factor.
      void navigate({ to: "/admin", replace: true });
      return;
    }
    const intent = serviceIntent(user.user_metadata["service_intent"]);
    if (!intent) return; // the objective dialog asks first, then this redirects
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
        <div className="auth-panel" key={`${modo}-${perfil ?? ""}`}>
          {modo === "recuperar" ? (
            <Recover onBack={() => go({ modo: "login" })} />
          ) : modo === "login" ? (
            <Login
              onSignup={() => go({ modo: "cadastro" })}
              onRecover={() => go({ modo: "recuperar" })}
            />
          ) : !perfil ? (
            <>
              <h1>Como você quer usar a CONECTA IA?</h1>
              <p className="auth-sub">Escolha seu caminho. Você pode mudar depois no seu perfil.</p>
              <div className="auth-choices">
                {profiles.map((p) => (
                  <button
                    type="button"
                    key={p.key}
                    className="auth-choice"
                    onClick={() => go({ perfil: p.key, modo: "cadastro" })}
                  >
                    <span className={`tool-icon ${p.tone}`}>
                      <p.icon />
                    </span>
                    <span className="min-w-0">
                      <strong>{p.title}</strong>
                      <span>{p.text}</span>
                    </span>
                    <ArrowRight size={18} className="shrink-0" />
                  </button>
                ))}
              </div>
              <p className="auth-switch">
                Já tem uma conta?{" "}
                <button type="button" onClick={() => go({ modo: "login" })}>
                  Entrar
                </button>
              </p>
            </>
          ) : (
            <Signup
              intent={perfil}
              welcome={profiles.find((p) => p.key === perfil)?.welcome ?? ""}
              title={profiles.find((p) => p.key === perfil)?.title ?? ""}
              onBack={() => go({ modo: "cadastro" })}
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

const empty = {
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
  password: "",
  confirm: "",
  terms: false,
};

function Signup({
  intent,
  title,
  welcome,
  onBack,
  onLogin,
}: {
  intent: ServiceIntent;
  title: string;
  welcome: string;
  onBack: () => void;
  onLogin: () => void;
}) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const set = (k: keyof typeof empty) => (v: string | boolean) =>
    setForm((f) => ({ ...f, [k]: v }));
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const schema =
      intent === "provide" ? providerSignup : intent === "hire" ? hirerSignup : jobSignup;
    const parsed = schema.safeParse(form);
    if (!parsed.success)
      return setErrors({
        ...issues(parsed.error),
        ...crossFieldIssues(intent === "hire" ? form : { ...form, hirerType: "pf" }),
      });
    setErrors({});
    const v = parsed.data as typeof form & { email: string; state: string };
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: v.email,
      password: v.password,
      options: {
        emailRedirectTo: `${window.location.origin}/entrar?boas_vindas=true`,
        data: {
          full_name: v.name,
          service_intent: intent,
          phone: v.phone,
          city: v.city,
          state: v.state,
          area: intent === "hire" ? (v.hirerType === "pj" ? v.company : "") : v.area,
          skills: intent === "provide" ? splitSkills(v.skills) : [],
          experience_level: intent === "hire" ? null : v.experience,
          work_mode: intent === "job" ? v.workMode : null,
          hirer_type: intent === "hire" ? v.hirerType : null,
          company_name: intent === "hire" && v.hirerType === "pj" ? v.company : "",
          terms_accepted: true,
        },
      },
    });
    setBusy(false);
    if (error) return setErrors({ form: authErrorMessage(error) });
    if (data.user && data.user.identities?.length === 0)
      return setErrors({ form: authErrorMessage({ code: "user_already_exists" }) });
    setSentTo(v.email);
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
    <form onSubmit={submit} noValidate>
      <button type="button" className="auth-back" onClick={onBack}>
        <ArrowLeft size={16} /> Trocar perfil
      </button>
      <span className="auth-kicker">{title}</span>
      <h1>Crie sua conta gratuita</h1>
      <p className="auth-sub">{welcome}</p>
      <div className="grid gap-3">
        {intent === "hire" && (
          <div className="segmented" role="group" aria-label="Tipo de contratante">
            {[
              { k: "pf", l: "Pessoa física" },
              { k: "pj", l: "Pessoa jurídica" },
            ].map((o) => (
              <Button
                key={o.k}
                type="button"
                variant="ghost"
                aria-pressed={form.hirerType === o.k}
                className={form.hirerType === o.k ? "selected" : ""}
                onClick={() => set("hirerType")(o.k)}
              >
                {o.l}
              </Button>
            ))}
          </div>
        )}
        <Field
          label={
            intent === "hire" && form.hirerType === "pj" ? "Nome do responsável" : "Nome completo"
          }
          error={errors["name"]}
        >
          <input
            className="field"
            autoComplete="name"
            maxLength={100}
            value={form.name}
            onChange={(e) => set("name")(e.target.value)}
          />
        </Field>
        {intent === "hire" && form.hirerType === "pj" && (
          <Field label="Empresa" error={errors["company"]}>
            <input
              className="field"
              autoComplete="organization"
              maxLength={160}
              value={form.company}
              onChange={(e) => set("company")(e.target.value)}
            />
          </Field>
        )}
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
              placeholder="(11) 99999-0000"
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
              placeholder="SP"
              value={form.state}
              onChange={(e) => set("state")(e.target.value)}
            />
          </Field>
        </div>
        {intent !== "hire" && (
          <Field
            label={intent === "provide" ? "Área de atuação" : "Área profissional de interesse"}
            error={errors["area"]}
          >
            <input
              className="field"
              maxLength={160}
              value={form.area}
              onChange={(e) => set("area")(e.target.value)}
            />
          </Field>
        )}
        {intent === "provide" && (
          <Field label="Especialidades, separadas por vírgula" error={errors["skills"]}>
            <input
              className="field"
              maxLength={2000}
              value={form.skills}
              onChange={(e) => set("skills")(e.target.value)}
            />
          </Field>
        )}
        {intent !== "hire" && (
          <div className="field-grid">
            <Field label="Nível de experiência" error={errors["experience"]}>
              <select
                className="field"
                value={form.experience}
                onChange={(e) => set("experience")(e.target.value)}
              >
                <option value="">Selecione</option>
                {experienceLevels.map((l) => (
                  <option key={l.key} value={l.key}>
                    {l.label}
                  </option>
                ))}
              </select>
            </Field>
            {intent === "job" && (
              <Field label="Modalidade desejada" error={errors["workMode"]}>
                <select
                  className="field"
                  value={form.workMode}
                  onChange={(e) => set("workMode")(e.target.value)}
                >
                  <option value="">Selecione</option>
                  {workModes.map((l) => (
                    <option key={l.key} value={l.key}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>
        )}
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
        <p className="form-note">Mínimo de 8 caracteres, com letras e números.</p>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={form.terms}
            onChange={(e) => set("terms")(e.target.checked)}
          />
          <span>Li e aceito os termos de uso e a política de privacidade.</span>
        </label>
        {errors["terms"] && <span className="field-error">{errors["terms"]}</span>}
        {errors["form"] && (
          <p className="form-error" role="alert">
            {errors["form"]}
          </p>
        )}
        <Button type="submit" className="h-11" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          {busy ? "Criando conta…" : "Criar conta gratuita"}
        </Button>
      </div>
      <p className="auth-switch">
        Já tem uma conta?{" "}
        <button type="button" onClick={onLogin}>
          Entrar
        </button>
      </p>
    </form>
  );
}

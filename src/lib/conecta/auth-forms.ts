import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Informe um e-mail válido.").max(254);
export const passwordRule = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres.")
  .max(72, "A senha pode ter no máximo 72 caracteres.")
  .regex(/[A-Za-z]/, "A senha precisa ter ao menos uma letra.")
  .regex(/\d/, "A senha precisa ter ao menos um número.");
const phone = z
  .string()
  .trim()
  .regex(/^[\d\s()+-]{10,20}$/, "Informe um telefone com DDD.");
const name = z.string().trim().min(3, "Informe seu nome completo.").max(100);
const city = z.string().trim().min(2, "Informe sua cidade.").max(120);
const state = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2}$/, "Informe a sigla do estado (ex.: SP).");
export const experienceLevels = [
  { key: "iniciante", label: "Iniciante" },
  { key: "intermediario", label: "Intermediário" },
  { key: "avancado", label: "Avançado" },
  { key: "especialista", label: "Especialista" },
] as const;
export const workModes = [
  { key: "remoto", label: "Remoto" },
  { key: "presencial", label: "Presencial" },
  { key: "hibrido", label: "Híbrido" },
] as const;
const experience = z.enum(["iniciante", "intermediario", "avancado", "especialista"], {
  message: "Escolha seu nível de experiência.",
});
const terms = z.literal(true, { message: "Aceite os termos de uso e a política de privacidade." });

export const loginSchema = z.object({ email, password: z.string().min(1, "Informe sua senha.") });

const base = { name, email, phone, city, state, password: passwordRule, confirm: z.string(), terms };
const matching = <T extends { password: string; confirm: string }>(v: T) => v.password === v.confirm;
const mismatch = { message: "As senhas não conferem.", path: ["confirm"] };

export const providerSignup = z
  .object({
    ...base,
    area: z.string().trim().min(2, "Informe sua área de atuação.").max(160),
    skills: z.string().trim().min(2, "Informe ao menos uma especialidade.").max(2000),
    experience,
  })
  .refine(matching, mismatch);

export const hirerSignup = z
  .object({
    ...base,
    hirerType: z.enum(["pf", "pj"]),
    company: z.string().trim().max(160),
  })
  .refine(matching, mismatch)
  .refine((v) => v.hirerType === "pf" || v.company.length >= 2, {
    message: "Informe o nome da empresa.",
    path: ["company"],
  });

export const jobSignup = z
  .object({
    ...base,
    area: z.string().trim().min(2, "Informe a área profissional de interesse.").max(160),
    experience,
    workMode: z.enum(["remoto", "presencial", "hibrido"], {
      message: "Escolha a modalidade desejada.",
    }),
  })
  .refine(matching, mismatch);

export const splitSkills = (v: string) =>
  v
    .split(",")
    .map((s) => s.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 30);

/** Supabase Auth messages in Brazilian Portuguese. */
export function authErrorMessage(error: { message?: string | undefined; code?: string | undefined } | null | undefined) {
  const m = `${error?.code ?? ""} ${error?.message ?? ""}`.toLowerCase();
  if (m.includes("invalid login") || m.includes("invalid_credentials"))
    return "E-mail ou senha incorretos.";
  if (m.includes("not confirmed") || m.includes("email_not_confirmed"))
    return "Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.";
  if (m.includes("already registered") || m.includes("user_already_exists") || m.includes("already exists"))
    return "Já existe uma conta com este e-mail. Entre ou recupere sua senha.";
  if (m.includes("pwned") || m.includes("weak_password") || m.includes("weak"))
    return "Esta senha é fraca ou já apareceu em vazamentos. Escolha outra.";
  if (m.includes("rate") || m.includes("429") || m.includes("too many"))
    return "Muitas tentativas. Aguarde alguns minutos e tente novamente.";
  if (m.includes("same_password") || m.includes("different from the old"))
    return "A nova senha precisa ser diferente da anterior.";
  return "Não foi possível concluir. Tente novamente.";
}

/** Cross-field checks shown together with field errors (object refinements only run once fields pass). */
export function crossFieldIssues(v: {
  password: string;
  confirm: string;
  hirerType?: string;
  company?: string;
}) {
  const out: Record<string, string> = {};
  if (v.confirm && v.password !== v.confirm) out["confirm"] = "As senhas não conferem.";
  if (v.hirerType === "pj" && (v.company ?? "").trim().length < 2)
    out["company"] = "Informe o nome da empresa.";
  return out;
}

// Browser-safe admin helpers. The database functions are the real permission check;
// these only decide which menu items a staff member sees.
export const staffRoles = [
  "super_admin",
  "admin",
  "financeiro",
  "marketing",
  "suporte",
  "moderador",
  "cursos",
  "dados",
  "operacoes",
] as const;
export type StaffRole = (typeof staffRoles)[number];

export const staffRoleLabel: Record<StaffRole, string> = {
  super_admin: "Super Administradora",
  admin: "Administrador geral",
  financeiro: "Financeiro",
  marketing: "Marketing",
  suporte: "Suporte",
  moderador: "Moderador",
  cursos: "Gestor de cursos",
  dados: "Analista de dados",
  operacoes: "Gestor de operações",
};

export function staffRole(value: unknown): StaffRole | null {
  return typeof value === "string" && (staffRoles as readonly string[]).includes(value)
    ? (value as StaffRole)
    : null;
}

export type AdminSection = "overview" | "users" | "moderation" | "audit" | "team" | "terms" | "fees" | "finance";

// Mirrors the allow-lists passed to require_staff in each admin database function.
const sectionRoles: Record<AdminSection, readonly StaffRole[]> = {
  overview: ["admin", "financeiro", "marketing", "dados", "operacoes"],
  users: ["admin", "suporte", "moderador", "operacoes"],
  moderation: ["admin", "moderador"],
  audit: ["admin"],
  team: ["admin"],
  terms: ["admin"],
  fees: ["admin", "financeiro"],
  finance: ["admin", "financeiro"],
};

export function canOpen(role: StaffRole | null, section: AdminSection): boolean {
  if (!role) return false;
  return role === "super_admin" || sectionRoles[section].includes(role);
}

/** Only the master account changes staff roles; nobody can grant the master role. */
export function canManageStaff(role: StaffRole | null): boolean {
  return role === "super_admin";
}

export const moderationReasonLabel: Record<string, string> = {
  email: "E-mail",
  link: "Link externo ou de pagamento",
  handle: "Perfil de rede social",
  phone: "Telefone ou número de contato",
  payment: "Pagamento ou negociação fora da plataforma",
  channel: "Contato por outro aplicativo",
  social: "Menção a rede social",
};

export const warningLevelLabel: Record<string, string> = {
  orientacao: "Orientação",
  advertencia: "Advertência formal",
  revisao: "Encaminhada à moderação",
};

export const protectedNegotiationMessage =
  "Para sua segurança, todas as negociações e pagamentos de serviços devem acontecer dentro do Conecta IA. Continue sua conversa utilizando nossas ferramentas de contratação protegida.";

/** Conversations where contact and payment details are blocked: freelance work and services. */
export function isProtectedMode(mode: string | null | undefined): boolean {
  return mode === "freelancer" || mode === "servicos";
}

export function percent(part: number, whole: number): string | null {
  if (!whole) return null;
  return `${Math.round((part / whole) * 1000) / 10}%`;
}

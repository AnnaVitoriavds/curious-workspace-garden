import type { ServiceIntent } from "./service-intent";

export type NavTo =
  | "/"
  | "/oportunidades"
  | "/match"
  | "/propostas"
  | "/contratos"
  | "/conversas"
  | "/perfil"
  | "/ia"
  | "/conexoes"
  | "/price"
  | "/publicar-projeto"
  | "/termos";

export type NavIcon =
  | "home"
  | "explore"
  | "match"
  | "proposal"
  | "contract"
  | "chat"
  | "profile"
  | "ai"
  | "network"
  | "price"
  | "publish"
  | "terms"
  | "academy"
  | "/academy";

export type NavItem = { to: NavTo; label: string; icon: NavIcon };
export type NavGroup = { title: string; items: NavItem[] };

/** Menu groups per objective. Only real, working pages are listed. */
export function navGroups(intent: ServiceIntent | null): NavGroup[] {
  if (intent === "hire")
    return [
      {
        title: "Contratações",
        items: [
          { to: "/", label: "Visão geral", icon: "home" },
          { to: "/publicar-projeto", label: "Publicar projeto", icon: "publish" },
          { to: "/oportunidades", label: "Projetos e vagas", icon: "explore" },
          { to: "/propostas", label: "Propostas recebidas", icon: "proposal" },
          { to: "/contratos", label: "Contratos", icon: "contract" },
          { to: "/conversas", label: "Mensagens", icon: "chat" },
        ],
      },
      {
        title: "Encontrar talentos",
        items: [
          { to: "/match", label: "Conecta Match", icon: "match" },
          { to: "/conexoes", label: "Minhas conexões", icon: "network" },
          { to: "/ia", label: "Assistente IA", icon: "ai" },
          { to: "/price", label: "Conecta Price", icon: "price" },
        ],
      },
      {
        title: "Minha conta",
        items: [
          { to: "/perfil", label: "Meu perfil", icon: "profile" },
          { to: "/termos", label: "Termos de uso", icon: "terms" },
        ],
      },
    ];
  const job = intent === "job";
  return [
    {
      title: "Minha jornada",
      items: [
        { to: "/", label: "Visão geral", icon: "home" },
        { to: "/oportunidades", label: job ? "Explorar vagas" : "Explorar projetos", icon: "explore" },
        { to: "/match", label: "Matches", icon: "match" },
        { to: "/propostas", label: "Minhas propostas", icon: "proposal" },
        { to: "/contratos", label: "Meus projetos", icon: "contract" },
        { to: "/conversas", label: "Mensagens", icon: "chat" },
      ],
    },
    {
      title: "Desenvolvimento profissional",
      items: [
        { to: "/perfil", label: "Meu perfil e portfólio", icon: "profile" },
        { to: "/ia", label: "Assistente IA", icon: "ai" },
        { to: "/conexoes", label: "Minhas conexões", icon: "network" },
        { to: "/price", label: "Precificar serviço", icon: "price" },
      ],
    },
    {
      title: "Minha conta",
      items: [{ to: "/termos", label: "Termos de uso", icon: "terms" }],
    },
  ];
}

/** The five phone tabs: Início, Explorar, Match, Mensagens, Perfil. */
export const bottomTabs: NavItem[] = [
  { to: "/", label: "Início", icon: "home" },
  { to: "/oportunidades", label: "Explorar", icon: "explore" },
  { to: "/academy", label: "Academy", icon: "academy" },
  { to: "/match", label: "Match", icon: "match" },
  { to: "/conversas", label: "Mensagens", icon: "chat" },
  { to: "/perfil", label: "Perfil", icon: "profile" },
];

export function isActive(path: string, to: NavTo) {
  return to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`);
}

export type ProfileFacts = {
  name?: string | null;
  title?: string | null;
  bio?: string | null;
  location?: string | null;
  skills?: string[] | null;
  avatar_path?: string | null;
  portfolio?: number;
};

/** Deterministic profile completeness: each of 7 checks is worth the same share. */
export function profileProgress(p: ProfileFacts) {
  const checks = [
    { label: "Foto de perfil", done: !!p.avatar_path },
    { label: "Nome", done: (p.name ?? "").trim().length >= 2 },
    { label: "Especialidade", done: (p.title ?? "").trim().length >= 2 },
    { label: "Apresentação", done: (p.bio ?? "").trim().length >= 40 },
    { label: "Cidade", done: (p.location ?? "").trim().length >= 2 },
    { label: "Ao menos 3 habilidades", done: (p.skills ?? []).length >= 3 },
    { label: "Um trabalho ou curso no portfólio", done: (p.portfolio ?? 0) >= 1 },
  ];
  const done = checks.filter((c) => c.done).length;
  return { percent: Math.round((done / checks.length) * 100), missing: checks.filter((c) => !c.done) };
}

import { BrandMark } from "@/components/conecta/brand-mark";
import { Link, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PersonAvatar } from "./person-avatar";
import { intentLabel } from "@/lib/conecta/avatar";
import {
  LayoutDashboard,
  Compass,
  HeartHandshake,
  FileSignature,
  ScrollText,
  MessageCircle,
  UserRound,
  Sparkles,
  Users,
  Calculator,
  FilePlus2,
  FileText,
  Search,
  Moon,
  Sun,
  Menu,
  X,
  LogOut,
  ArrowUpRight,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useSession } from "./session";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Notifications } from "./notifications";
import { useConnectionUpdates } from "./use-connections";
import { useStaff } from "./use-staff";
import { serviceIntent } from "@/lib/conecta/service-intent";
import { bottomTabs, isActive, navGroups, type NavIcon } from "@/lib/conecta/navigation";

const icons: Record<NavIcon, LucideIcon> = {
  home: LayoutDashboard,
  explore: Compass,
  match: HeartHandshake,
  proposal: FileSignature,
  contract: ScrollText,
  chat: MessageCircle,
  profile: UserRound,
  ai: Sparkles,
  network: Users,
  price: Calculator,
  publish: FilePlus2,
  terms: FileText,
};

const themeKey = "conecta:theme";
const collapseKey = "conecta:sidebar-collapsed";

export function Shell({ children }: { children: ReactNode }) {
  useConnectionUpdates();
  const { user, signIn } = useSession();
  const staff = useStaff();
  const path = useLocation().pathname;
  const [mobile, setMobile] = useState(false);
  const [dark, setDark] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  useEffect(() => {
    const stored = localStorage.getItem(themeKey);
    const wantDark = stored ? stored === "dark" : false;
    document.documentElement.classList.toggle("dark", wantDark);
    setDark(wantDark);
    setCollapsed(localStorage.getItem(collapseKey) === "1");
  }, []);
  useEffect(() => setMobile(false), [path]);
  const name =
    (typeof user?.user_metadata["full_name"] === "string"
      ? user.user_metadata["full_name"].split(" ")[0]
      : undefined) ?? "Sua conta";
  const { data: own } = useQuery({
    queryKey: ["profile", user?.id, "avatar"],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from("profiles")
        .select("avatar_path,service_intent")
        .eq("id", user.id)
        .maybeSingle();
      return data;
    },
  });
  if ((path === "/" && !user) || path === "/entrar" || path === "/redefinir-senha" || path.startsWith("/admin"))
    return <>{children}</>;
  const intent = serviceIntent(user?.user_metadata["service_intent"] ?? own?.service_intent);
  const groups = navGroups(intent);
  const current =
    groups.flatMap((g) => g.items).find((n) => isActive(path, n.to))?.label ?? "CONECTA IA";
  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem(themeKey, next ? "dark" : "light");
  }
  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem(collapseKey, next ? "1" : "0");
  }
  return (
    <div className={`cx-app ${collapsed ? "is-collapsed" : ""}`}>
      <aside className={`cx-side ${mobile ? "is-open" : ""}`} aria-label="Menu principal">
        <div className="cx-side-head">
          <Link to="/" className="cx-brand" title="CONECTA IA">
            <BrandMark size={34} />
            <span className="cx-hide-collapsed">
              Conecta <b>IA</b>
            </span>
          </Link>
          <button
            type="button"
            className="cx-icon-btn cx-desktop-only"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
          <button
            type="button"
            className="cx-icon-btn cx-mobile-only"
            onClick={() => setMobile(false)}
            aria-label="Fechar menu"
          >
            <X size={18} />
          </button>
        </div>
        <nav className="cx-nav">
          {groups.map((g) => (
            <div key={g.title} className="cx-nav-group">
              <p className="cx-nav-title cx-hide-collapsed">{g.title}</p>
              {g.items.map((n) => {
                const Icon = icons[n.icon];
                const active = isActive(path, n.to);
                return (
                  <Link
                    key={n.to + n.label}
                    to={n.to}
                    className={`cx-nav-item ${active ? "is-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? n.label : undefined}
                  >
                    <Icon size={18} strokeWidth={1.8} />
                    <span className="cx-hide-collapsed">{n.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
          {staff.data && (
            <div className="cx-nav-group">
              <p className="cx-nav-title cx-hide-collapsed">Administração</p>
              <Link to="/admin" className="cx-nav-item" title={collapsed ? "Central de comando" : undefined}>
                <ShieldCheck size={18} strokeWidth={1.8} />
                <span className="cx-hide-collapsed">Central de comando</span>
              </Link>
            </div>
          )}
        </nav>
        <div className="cx-side-account">
          {user ? (
            <PersonAvatar name={name} path={own?.avatar_path} />
          ) : (
            <span className="avatar">
              <UserRound size={18} />
            </span>
          )}
          <div className="cx-hide-collapsed min-w-0">
            <strong>{user ? name : "Vamos nos conectar?"}</strong>
            <span>
              {user ? (intentLabel(own?.service_intent) ?? "Conta profissional") : "Entre para começar"}
            </span>
          </div>
          <button
            type="button"
            className="cx-icon-btn cx-hide-collapsed"
            title={user ? "Sair da conta" : "Entrar"}
            aria-label={user ? "Sair da conta" : "Entrar"}
            onClick={async () => {
              if (user) {
                const { error } = await supabase.auth.signOut();
                if (error) toast.error("Não conseguimos encerrar sua sessão. Tente de novo.");
              } else signIn();
            }}
          >
            {user ? <LogOut size={17} /> : <ArrowUpRight size={17} />}
          </button>
        </div>
      </aside>
      {mobile && <div className="cx-overlay" onClick={() => setMobile(false)} />}
      <div className="cx-main">
        <header className="cx-top">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              className="cx-icon-btn cx-mobile-only"
              aria-label="Abrir menu completo"
              onClick={() => setMobile(true)}
            >
              <Menu size={20} />
            </button>
            <Link to="/" className="cx-brand cx-mobile-only" aria-label="Início">
              <BrandMark size={28} />
            </Link>
            <span className="cx-crumb">
              <span className="cx-desktop-only">Meu espaço /</span> <strong>{current}</strong>
            </span>
          </div>
          <div className="cx-top-actions">
            {user && (
              <div className="cx-desktop-only flex items-center gap-2">
                <select
                  className="field text-xs py-1 h-9 bg-muted/50"
                  aria-label="Seletor de modalidade"
                  value={intent}
                  onChange={async (e) => {
                    const val = e.target.value as ServiceIntent;
                    await supabase.auth.updateUser({ data: { service_intent: val } });
                    await supabase.from("profiles").update({ service_intent: val }).eq("id", user.id);
                    toast.success("Modalidade alterada com sucesso.");
                    window.location.reload();
                  }}
                >
                  <option value="provide">Prestador de serviço</option>
                  <option value="hire">Contratante</option>
                  <option value="job">Candidato a emprego</option>
                  <option value="company">Empresa</option>
                </select>
              </div>
            )}
            <form className="cx-search" action="/oportunidades" role="search">
              <Search size={16} />
              <input
                name="q"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar projetos, vagas e serviços"
                aria-label="Buscar projetos, vagas e serviços"
              />
              <kbd>Enter</kbd>
            </form>
            <button
              type="button"
              className="cx-icon-btn"
              onClick={toggleTheme}
              title={dark ? "Modo claro" : "Modo escuro"}
              aria-label={dark ? "Modo claro" : "Modo escuro"}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Notifications />
            {!user && (
              <Button size="sm" onClick={() => signIn()}>
                Entrar <ArrowUpRight />
              </Button>
            )}
          </div>
        </header>
        <main className="page-content cx-page">
          {user && own && !own.avatar_path && path !== "/perfil" && (
            <div className="cx-reminder">
              <span className="cx-reminder-icon">
                <UserRound size={18} />
              </span>
              <p className="min-w-0">
                <strong>Adicione sua foto de perfil.</strong> Perfis com foto transmitem mais
                confiança nos matches, propostas e conversas.
              </p>
              <Button asChild size="sm" variant="outline">
                <Link to="/perfil">Adicionar foto</Link>
              </Button>
            </div>
          )}
          {children}
        </main>
        <footer className="app-footer">
          <span>© 2026 CONECTA IA</span>
          <span>Uma nova experiência para o futuro do trabalho.</span>
          <Link to="/termos" className="underline-offset-4 hover:underline">
            Termos de uso
          </Link>
        </footer>
      </div>
      <nav className="cx-tabs" aria-label="Navegação principal">
        {bottomTabs.map((t) => {
          const Icon = icons[t.icon];
          const active = isActive(path, t.to);
          return (
            <Link
              key={t.to}
              to={t.to}
              className={`cx-tab ${active ? "is-active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={21} strokeWidth={active ? 2.2 : 1.8} />
              <span>{t.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

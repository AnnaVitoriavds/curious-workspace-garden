import { BrandMark } from "@/components/conecta/brand-mark";
import { Link, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PersonAvatar } from "./person-avatar";
import { intentLabel } from "@/lib/conecta/avatar";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  HeartHandshake,
  Sparkles,
  Calculator,
  Users,
  UserRound,
  Search,
  Bell,
  ArrowUpRight,
  Moon,
  Sun,
  Menu,
  X,
  LogOut,
  Compass,
  MessageCircle,
  FileSignature,
  ShieldCheck,
  ScrollText,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useSession } from "./session";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Notifications } from "./notifications";
import { useConnectionUpdates } from "./use-connections";
import { useStaff } from "./use-staff";
const nav = [
  { to: "/" as const, label: "Visão geral", icon: LayoutDashboard },
  { to: "/oportunidades" as const, label: "Oportunidades", icon: BriefcaseBusiness },
  { to: "/propostas" as const, label: "Propostas", icon: FileSignature },
  { to: "/contratos" as const, label: "Contratos", icon: ScrollText },
  { to: "/match" as const, label: "Conecta Match", icon: HeartHandshake },
  { to: "/conexoes" as const, label: "Minhas conexões", icon: Users },
  { to: "/conversas" as const, label: "Conversas", icon: MessageCircle },
  { to: "/ia" as const, label: "IA Conecta", icon: Sparkles },
  { to: "/price" as const, label: "Conecta Price", icon: Calculator },
  { to: "/perfil" as const, label: "Meu perfil", icon: UserRound },
];
export function Shell({ children }: { children: ReactNode }) {
  useConnectionUpdates();
  const { user, signIn } = useSession();
  const staff = useStaff();
  const path = useLocation().pathname;
  const [mobile, setMobile] = useState(false);
  const [dark, setDark] = useState(false);
  const [search, setSearch] = useState("");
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
  if (path === "/entrar" || path === "/redefinir-senha" || path.startsWith("/admin"))
    return <>{children}</>;
  function toggleTheme() {
    setDark((v) => !v);
    document.documentElement.classList.toggle("dark");
  }
  return (
    <div className="app-layout">
      <aside className={`sidebar ${mobile ? "is-open" : ""}`}>
        <Link to="/" className="brand">
          <BrandMark />
          <span>
            CONECTA <b>IA</b>
          </span>
        </Link>
        <Button
          className="mobile-close"
          variant="ghost"
          size="icon"
          aria-label="Fechar menu"
          onClick={() => setMobile(false)}
        >
          <X />
        </Button>
        <div className="workspace-label">
          <span className="status-dot" /> Seu espaço profissional
        </div>
        <nav>
          <p className="nav-caption">PRINCIPAL</p>
          {nav.slice(0, 6).map((n) => (
            <Button
              asChild
              variant="ghost"
              key={n.to}
              className={`nav-item ${path === n.to ? "active" : ""}`}
            >
              <Link to={n.to} onClick={() => setMobile(false)}>
                <n.icon />
                {n.label}
                {n.to === "/match" && <span className="mini-tag">NOVO</span>}
              </Link>
            </Button>
          ))}
          {staff.data && (
            <Button asChild variant="ghost" className="nav-item">
              <Link to="/admin" onClick={() => setMobile(false)}>
                <ShieldCheck />
                Central de comando
              </Link>
            </Button>
          )}
          <p className="nav-caption mt-7">SEU POTENCIAL, AMPLIADO</p>
          {nav.slice(6).map((n) => (
            <Button
              asChild
              variant="ghost"
              key={n.to}
              className={`nav-item ${path === n.to ? "active" : ""}`}
            >
              <Link to={n.to} onClick={() => setMobile(false)}>
                <n.icon />
                {n.label}
                {n.to === "/ia" && <span className="tiny-spark">✦</span>}
              </Link>
            </Button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="first-opportunity">
            <span className="first-icon">
              <Compass size={20} />
            </span>
            <h3>
              Seu primeiro passo
              <br />
              pode mudar tudo.
            </h3>
            <p>Construa seu próximo capítulo profissional.</p>
            <Button asChild variant="link" className="p-0 h-auto">
              <Link to="/ia" search={{ tool: "Carreira" }}>
                Começar minha jornada <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <div className="sidebar-account">
            {user ? (
              <PersonAvatar name={name} path={own?.avatar_path} />
            ) : (
              <span className="avatar">
                <UserRound size={18} />
              </span>
            )}
            <div>
              <strong>{user ? name : "Vamos nos conectar?"}</strong>
              <span>
                {user
                  ? (intentLabel(own?.service_intent) ?? "Conta profissional")
                  : "Entre para começar"}
              </span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              title={user ? "Sair da conta" : "Entrar"}
              aria-label={user ? "Sair da conta" : "Entrar"}
              onClick={async () => {
                if (user) {
                  const { error } = await supabase.auth.signOut();
                  if (error) toast.error("Não foi possível sair.");
                } else signIn();
              }}
            >
              {user ? <LogOut /> : <ArrowUpRight />}
            </Button>
          </div>
        </div>
      </aside>
      {mobile && <div className="mobile-overlay" onClick={() => setMobile(false)} />}
      <div className="main-column">
        <header className="topbar">
          <div className="flex items-center gap-3">
            <Button
              className="mobile-menu"
              variant="ghost"
              size="icon"
              aria-label="Abrir menu"
              onClick={() => setMobile(true)}
            >
              <Menu />
            </Button>
            <span className="breadcrumb">
              Meu espaço <span>/</span>{" "}
              <strong>{nav.find((n) => n.to === path)?.label ?? "CONECTA IA"}</strong>
            </span>
          </div>
          <div className="header-actions">
            <form className="global-search" action="/oportunidades">
              <Search size={16} />
              <input
                name="q"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar oportunidades..."
                aria-label="Buscar oportunidades"
              />
            </form>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              title={dark ? "Modo claro" : "Modo escuro"}
              aria-label={dark ? "Modo claro" : "Modo escuro"}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
            <Notifications />
            <Button
              variant={user ? "secondary" : "default"}
              className="account-button"
              onClick={() => {
                if (!user) signIn();
                else window.location.assign("/perfil");
              }}
            >
              {user ? name : "Entrar"}
              {user ? <UserRound /> : <ArrowUpRight />}
            </Button>
          </div>
        </header>
        <main className="page-content">
          {user && own && !own.avatar_path && path !== "/perfil" && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
              <p className="min-w-0 text-sm">
                <strong>Adicione sua foto de perfil.</strong> Profissionais, contratantes e empresas
                com foto transmitem mais confiança nos matches, propostas e conversas.
              </p>
              <Button asChild size="sm">
                <Link to="/perfil">
                  <UserRound /> Adicionar foto
                </Link>
              </Button>
            </div>
          )}
          {children}
        </main>
        <footer className="app-footer">
          <span>© 2026 CONECTA IA</span>
          <span>A conexão certa. O valor justo.</span>
          <Link to="/termos" className="underline-offset-4 hover:underline">
            Termos de uso
          </Link>
          <span className="flex items-center gap-2">
            <span className="status-dot" /> Conexões que transformam
          </span>
        </footer>
      </div>
    </div>
  );
}

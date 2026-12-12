import { createFileRoute, Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  ScrollText,
  UserCog,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  ArrowLeft,
  LoaderCircle,
  Lock,
  Moon,
  Sun,
  FileText,
  Percent, Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/conecta/session";
import { useStaff } from "@/components/conecta/use-staff";
import { AdminMfaGate } from "@/components/conecta/admin-mfa";
import { BrandMark } from "@/components/conecta/brand-mark";
import { supabase } from "@/integrations/supabase/client";
import { canOpen, staffRoleLabel, type AdminSection, type StaffRole } from "@/lib/conecta/admin";
import { pageHead } from "@/lib/conecta/meta";
import { useIsMobile } from "@/hooks/use-mobile";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      ...pageHead("Central de comando", "Painel administrativo da CONECTA IA.").meta,
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
});

const sections: { to: string; label: string; icon: typeof Users; section: AdminSection }[] = [
  { to: "/admin", label: "Visão geral", icon: LayoutDashboard, section: "overview" },
  { to: "/admin/usuarios", label: "Gestão de usuários", icon: Users, section: "users" },
  { to: "/admin/moderacao", label: "Moderação", icon: ShieldAlert, section: "moderation" },
  { to: "/admin/termos", label: "Termos de uso", icon: FileText, section: "terms" },
  { to: "/admin/taxas", label: "Taxas (SmartFee)", icon: Percent, section: "fees" },
  { to: "/admin/financeiro", label: "Financeiro", icon: Wallet, section: "finance" },
  { to: "/admin/equipe", label: "Administradores", icon: UserCog, section: "team" },
  { to: "/admin/auditoria", label: "Auditoria", icon: ScrollText, section: "audit" },
  { to: "/admin/academy", label: "Academy (Cursos)", icon: FileText, section: "users" },
];

function AdminLayout() {
  const { user, loading } = useSession();
  const staff = useStaff();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && !user) void navigate({ to: "/entrar", replace: true });
  }, [loading, user, navigate]);
  if (loading || !user || staff.isLoading)
    return (
      <div className="admin-gate dark">
        <LoaderCircle className="animate-spin" />
      </div>
    );
  if (!staff.data)
    return (
      <div className="admin-gate dark">
        <div className="admin-gate-card">
          <Lock className="admin-gate-icon" />
          <h1>Acesso restrito</h1>
          <p>Esta área é exclusiva da equipe administrativa da CONECTA IA.</p>
          <Button asChild>
            <Link to="/">Voltar ao meu espaço</Link>
          </Button>
        </div>
      </div>
    );
  return (
    <AdminMfaGate>
      <AdminShell role={staff.data.role} />
    </AdminMfaGate>
  );
}

function AdminShell({ role }: { role: StaffRole }) {
  const { user } = useSession();
  const path = useLocation().pathname.replace(/\/$/, "") || "/admin";
  const [wantCollapsed, setCollapsed] = useState(false);
  const isMobile = useIsMobile();
  const collapsed = wantCollapsed || isMobile;
  const [light, setLight] = useState(false);
  const logged = useRef(false);
  useEffect(() => {
    if (logged.current) return;
    logged.current = true;
    const key = `conecta:admin-access:${user?.id}`;
    if (sessionStorage.getItem(key)) return;
    void supabase.rpc("admin_log_access").then(({ error }) => {
      if (!error) sessionStorage.setItem(key, "1");
    });
  }, [user?.id]);
  const name =
    typeof user?.user_metadata["full_name"] === "string"
      ? user.user_metadata["full_name"]
      : "Equipe";
  const allowed = sections.filter((s) => canOpen(role, s.section));
  return (
    <div className={`admin-root ${light ? "" : "dark"} ${collapsed ? "is-collapsed" : ""}`}>
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <BrandMark size={34} />
          {!collapsed && (
            <span>
              Conecta <b>IA</b>
              <small>Central de comando</small>
            </span>
          )}
        </div>
        <nav>
          {allowed.map((s) => (
            <Link
              key={s.to}
              to={s.to}
              className={`admin-nav ${path === s.to ? "active" : ""}`}
              title={collapsed ? s.label : undefined}
            >
              <s.icon size={18} />
              {!collapsed && s.label}
            </Link>
          ))}
        </nav>
        <div className="admin-sidebar-foot">
          {!collapsed && (
            <div className="admin-me">
              <strong>{name}</strong>
              <span>{staffRoleLabel[role]}</span>
            </div>
          )}
          <Link to="/" className="admin-nav" title="Voltar à plataforma">
            <ArrowLeft size={18} />
            {!collapsed && "Voltar à plataforma"}
          </Link>
          <button
            type="button"
            className="admin-nav"
            title="Sair"
            onClick={() => void supabase.auth.signOut()}
          >
            <LogOut size={18} />
            {!collapsed && "Sair"}
          </button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <Button
            variant="ghost"
            size="icon"
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            onClick={() => setCollapsed((v) => !v)}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
          <span className="admin-crumb">
            {allowed.find((s) => s.to === path)?.label ?? "Central de comando"}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto"
            aria-label={light ? "Modo escuro" : "Modo claro"}
            onClick={() => setLight((v) => !v)}
          >
            {light ? <Moon /> : <Sun />}
          </Button>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

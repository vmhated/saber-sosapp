import { useEffect, useRef } from "react";
import {
  ShieldAlert,
  Users,
  BookOpen,
  History,
  LayoutDashboard,
  Megaphone,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { useRole } from "@/hooks/use-platform";
import { Link, Outlet, useLocation } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function AdminCMSLayout() {
  const { isSuperAdmin, isEditor, isModerator, ready } = useRole();
  const location = useLocation();
  const navRef = useRef<HTMLElement>(null);

  // On phones the tabs scroll sideways, so bring the current one into view.
  useEffect(() => {
    let cancelled = false;
    const showCurrent = () => {
      const nav = navRef.current;
      const current = nav?.querySelector<HTMLElement>("[aria-current=page]");
      if (cancelled || !nav || !current) return;
      nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
    };
    showCurrent();
    // The web font changes the tab widths when it arrives.
    void document.fonts?.ready.then(showCurrent);
    return () => {
      cancelled = true;
    };
  }, [location.pathname, isSuperAdmin]);

  if (ready && !isSuperAdmin && !isEditor && !isModerator) {
    return (
      <>
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <ShieldAlert className="mb-4 size-12 text-destructive" />
          <h1 className="text-2xl font-bold">Acesso Restrito</h1>
          <p className="text-muted-foreground">
            Você precisa de privilégios administrativos para acessar esta área.
          </p>
          <Button asChild className="mt-6 rounded-full">
            <Link to="/dashboard">Voltar ao Dashboard</Link>
          </Button>
        </div>
      </>
    );
  }

  const navItems = [
    { label: "Central de Gestão", icon: LayoutDashboard, href: "/admin", exact: true },
    { label: "CMS Educacional", icon: BookOpen, href: "/admin/content" },
    { label: "Módulos", icon: History, href: "/admin/modules" },
    { label: "Usuários", icon: Users, href: "/admin/usuarios", superAdminOnly: true },
    { label: "Comunicação", icon: Megaphone, href: "/admin/notificacoes", superAdminOnly: true },
    { label: "Convites", icon: UserPlus, href: "/admin/invites" },
    { label: "Auditoria", icon: ShieldCheck, href: "/admin/auditoria", superAdminOnly: true },
  ];

  return (
    <>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-border pb-6">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Painel Administrativo
            </h1>
            <p className="text-muted-foreground text-xs uppercase font-bold tracking-widest">
              S.O.S Saber • Gestão & Operação da Plataforma
            </p>
          </div>

          <nav
            ref={navRef}
            aria-label="Administração"
            className="relative flex gap-1.5 overflow-x-auto rounded-full border border-border/50 bg-muted/40 p-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden"
          >
            {navItems.map((item) => {
              if (item.superAdminOnly && !isSuperAdmin) return null;
              const isActive = item.exact
                ? location.pathname === "/admin" || location.pathname === "/admin/"
                : location.pathname.startsWith(item.href);
              return (
                <Button
                  key={item.href}
                  asChild
                  variant={isActive ? "secondary" : "ghost"}
                  size="sm"
                  className={`shrink-0 rounded-full px-4 text-xs font-bold transition-all ${
                    isActive ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  <Link to={item.href as any} activeOptions={{ exact: !!item.exact }}>
                    <item.icon className="mr-1.5 size-3.5" />
                    {item.label}
                  </Link>
                </Button>
              );
            })}
          </nav>
        </div>
        <Outlet />
      </div>
    </>
  );
}

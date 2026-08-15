import { AppShell } from "@/components/AppShell";
import { ShieldAlert, BookOpen, History, LayoutDashboard } from "lucide-react";
import { useRole } from "@/hooks/use-platform";
import { Link, Outlet, useLocation } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function AdminCMSLayout() {
  const { isSuperAdmin, ready } = useRole();
  const location = useLocation();

  if (ready && !isSuperAdmin) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <ShieldAlert className="mb-4 size-12 text-destructive" />
          <h1 className="text-2xl font-bold">Acesso Restrito</h1>
          <p className="text-muted-foreground">Você precisa de privilégios de Super Admin para gerenciar conteúdo.</p>
          <Button asChild className="mt-6 rounded-full">
            <Link to="/dashboard">Voltar ao Dashboard</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const navItems = [
    { label: "Dashboard", icon: LayoutDashboard, href: "/admin/content" },
    { label: "Módulos", icon: BookOpen, href: "/admin/modules" },
    { label: "Histórico", icon: History, href: "/admin/content/history" },
  ];

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-extrabold tracking-tight">CMS Educacional</h1>
            <p className="text-muted-foreground text-sm uppercase font-bold tracking-widest">Painel Administrativo</p>
          </div>
          <nav className="flex gap-2 p-1 bg-muted/30 rounded-full border border-border/50">
            {navItems.map((item) => {
              const isActive = location.pathname.startsWith(item.href);
              return (
                <Button
                  key={item.href}
                  asChild
                  variant={isActive ? "secondary" : "ghost"}
                  size="sm"
                  className="rounded-full px-5 font-bold"
                >
                  <Link to={item.href as any}>
                    <item.icon className="mr-2 size-4" />
                    {item.label}
                  </Link>
                </Button>
              );
            })}
          </nav>
        </div>
        <Outlet />
      </div>
    </AppShell>
  );
}

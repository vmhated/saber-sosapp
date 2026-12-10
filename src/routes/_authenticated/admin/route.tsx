import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { AdminCMSLayout } from "@/components/admin/CMSLayout";
import { CmsTopHeader } from "@/components/admin/CmsTopHeader";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { useRole } from "@/hooks/use-platform";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminRouteLayout,
});

function AdminRouteLayout() {
  const location = useLocation();
  const { isStaff, isSuperAdmin, ready } = useRole();

  if (ready && !isStaff) {
    return (
      <AppShell>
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
      </AppShell>
    );
  }

  const isSuperAdminRoute =
    location.pathname.startsWith("/admin/usuarios") ||
    location.pathname.startsWith("/admin/notificacoes") ||
    location.pathname.startsWith("/admin/auditoria");

  if (ready && isSuperAdminRoute && !isSuperAdmin) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <ShieldAlert className="mb-4 size-12 text-destructive" />
          <h1 className="text-2xl font-bold">Acesso Restrito ao Super Admin</h1>
          <p className="text-muted-foreground">
            Apenas Super Administradores podem acessar esta seção.
          </p>
          <Button asChild className="mt-6 rounded-full">
            <Link to="/admin">Voltar ao Painel</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  // Se for qualquer rota de CMS Educacional (visão geral, módulos, edição de aula)
  const isCmsRoute =
    location.pathname.startsWith("/admin/content") ||
    location.pathname.startsWith("/admin/modules");

  if (isCmsRoute) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col h-screen w-screen overflow-hidden text-foreground">
        <CmsTopHeader />
        <main className="flex-1 flex overflow-hidden min-h-0">
          <Outlet />
        </main>
      </div>
    );
  }

  return <AdminCMSLayout />;
}

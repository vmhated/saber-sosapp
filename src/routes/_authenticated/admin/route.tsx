import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { AdminCMSLayout } from "@/components/admin/CMSLayout";
import { CmsTopHeader } from "@/components/admin/CmsTopHeader";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminRouteLayout,
});

function AdminRouteLayout() {
  const location = useLocation();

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

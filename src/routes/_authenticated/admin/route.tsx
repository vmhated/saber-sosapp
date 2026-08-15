import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { AdminCMSLayout } from "@/components/admin/CMSLayout";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminRouteLayout,
});

function AdminRouteLayout() {
  const { pathname } = Route.useSearch() as any; // Search might not be used here, use useLocation
  const location = useLocation();
  
  // Se for uma rota de edição de aula, não usamos o CMSLayout padrão para permitir tela cheia
  const isLessonEdit = location.pathname.includes('/lessons/') && location.pathname.endsWith('/edit');
  
  if (isLessonEdit) {
    return <Outlet />;
  }
  
  return <AdminCMSLayout />;
}


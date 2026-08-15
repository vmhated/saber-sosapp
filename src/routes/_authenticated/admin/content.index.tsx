import { createFileRoute, Link } from "@tanstack/react-router";
import { useModules, useLearningPath } from "@/hooks/use-platform";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, FileText, CheckCircle2, Clock, Play, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/content/")({
  component: AdminContentDashboard,
});

function AdminContentDashboard() {
  const { data: modules, isLoading: modulesLoading } = useModules(true);
  const { states } = useLearningPath(); // Note: useLearningPath currently filters by published in queries.ts, 
                                       // might need to adjust queries.ts for full admin view.

  const stats = {
    totalModules: modules?.length || 0,
    publishedModules: modules?.filter(m => m.status === 'published').length || 0,
    draftModules: modules?.filter(m => m.status === 'draft').length || 0,
    archivedModules: modules?.filter(m => m.status === 'rejected' || m.status === 'approved').length || 0, // Simplified
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="soft-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Módulos</CardTitle>
            <BookOpen className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalModules}</div>
          </CardContent>
        </Card>
        <Card className="soft-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Publicados</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.publishedModules}</div>
          </CardContent>
        </Card>
        <Card className="soft-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rascunhos</CardTitle>
            <AlertCircle className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.draftModules}</div>
          </CardContent>
        </Card>
        <Card className="soft-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tempo Médio Estudo</CardTitle>
            <Clock className="h-4 w-4 text-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12h</div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold">Resumo da Estrutura</h2>
        <div className="grid gap-4">
          {modules?.map(module => (
            <div key={module.id} className="soft-card border border-border p-4 flex items-center justify-between bg-card/40 backdrop-blur-sm">
              <div className="flex items-center gap-4">
                <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <BookOpen className="size-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">{module.title}</h3>
                  <p className="text-xs text-muted-foreground">{module.status === 'published' ? '🟢 Publicado' : '🟡 Rascunho'}</p>
                </div>
              </div>
              <Button asChild variant="ghost" size="sm" className="rounded-full font-bold">
                <Link to={`/admin/modules/${module.id}/edit` as any}>Gerenciar</Link>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Button({ children, ...props }: any) {
  return <button className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50" {...props}>{children}</button>;
}

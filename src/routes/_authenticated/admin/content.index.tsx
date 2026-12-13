import { createFileRoute, Link } from "@tanstack/react-router";
import { useModules } from "@/hooks/use-platform";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Clock,
  Plus,
  Eye,
  Pencil,
  FileText,
  Layers,
  ArrowRight,
} from "lucide-react";
import { CmsBreadcrumb } from "@/components/admin/CmsBreadcrumb";
import { CmsSidebar } from "@/components/admin/CmsSidebar";

export const Route = createFileRoute("/_authenticated/admin/content/")({
  head: () => ({
    meta: [
      { title: "CMS Educacional — S.O.S Saber Admin" },
      {
        name: "description",
        content: "Gestão completa da estrutura educacional, módulos, aulas e materiais.",
      },
    ],
  }),
  component: AdminContentDashboard,
});

function AdminContentDashboard() {
  const { data: modules, isLoading: modulesLoading } = useModules(true);

  const stats = {
    totalModules: modules?.length || 0,
    publishedModules: modules?.filter((m) => m.status === "published").length || 0,
    draftModules: modules?.filter((m) => m.status === "draft").length || 0,
    archivedModules:
      modules?.filter(
        (m) => (m.status as string) === "archived" || (m.status as string) === "approved",
      ).length || 0,
  };

  return (
    <div className="flex flex-1 h-full w-full overflow-hidden bg-background">
      {/* Left Tree Sidebar */}
      <CmsSidebar />

      {/* Main Content Area */}
      <div className="min-w-0 flex-1 overflow-y-auto p-4 pb-24 sm:p-8 sm:pb-24 lg:pb-8 space-y-8">
        {/* Top Header & Breadcrumb */}
        <div className="space-y-4">
          <CmsBreadcrumb items={[{ label: "Visão Geral da Estrutura", active: true }]} />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground flex items-center gap-2.5">
                <BookOpen className="size-7 text-primary" /> CMS Educacional
              </h1>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                Organize e gerencie módulos, aulas, vídeos e atividades em um único ambiente.
              </p>
            </div>

            <Button
              asChild
              className="rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-xs shadow-sm gap-2"
            >
              <Link to="/admin/modules">
                <Plus className="size-4" /> Gerenciar Módulos
              </Link>
            </Button>
          </div>
        </div>

        {/* Overview Metric Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="rounded-3xl border border-border/80 bg-card shadow-xs p-5 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase tracking-wider">
              <span>Total de Módulos</span>
              <BookOpen className="size-4 text-primary" />
            </div>
            <div className="text-3xl font-black text-foreground">{stats.totalModules}</div>
            <p className="text-[11px] text-muted-foreground">Módulos cadastrados</p>
          </Card>

          <Card className="rounded-3xl border border-border/80 bg-card shadow-xs p-5 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase tracking-wider">
              <span>Publicados</span>
              <CheckCircle2 className="size-4 text-emerald-500" />
            </div>
            <div className="text-3xl font-black text-foreground">{stats.publishedModules}</div>
            <p className="text-[11px] text-emerald-600 font-bold">Disponíveis aos alunos</p>
          </Card>

          <Card className="rounded-3xl border border-border/80 bg-card shadow-xs p-5 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase tracking-wider">
              <span>Rascunhos</span>
              <AlertCircle className="size-4 text-amber-500" />
            </div>
            <div className="text-3xl font-black text-foreground">{stats.draftModules}</div>
            <p className="text-[11px] text-amber-600 font-bold">Em desenvolvimento</p>
          </Card>

          <Card className="rounded-3xl border border-border/80 bg-card shadow-xs p-5 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase tracking-wider">
              <span>Carga Horária</span>
              <Clock className="size-4 text-purple-500" />
            </div>
            <div className="text-3xl font-black text-foreground">12h</div>
            <p className="text-[11px] text-muted-foreground">Estimada da plataforma</p>
          </Card>
        </div>

        {/* Modules Hierarchy Grid */}
        <div className="space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
            <Layers className="size-4 text-primary" /> Módulos Cadastrados
          </h2>

          <div className="grid gap-4">
            {modulesLoading ? (
              <div className="p-12 text-center text-muted-foreground font-semibold">
                Carregando estrutura educacional...
              </div>
            ) : modules?.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground text-xs font-semibold border border-dashed rounded-3xl">
                Nenhum módulo cadastrado na plataforma.
              </div>
            ) : (
              modules?.map((mod, idx) => (
                <div
                  key={mod.id}
                  className="rounded-3xl border border-border/80 bg-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-primary/40 hover:shadow-md transition-all group"
                >
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-black text-sm shrink-0">
                      M{idx + 1}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-extrabold text-foreground text-base group-hover:text-primary transition-colors">
                          {mod.title}
                        </h3>
                        <Badge
                          variant="outline"
                          className={
                            mod.status === "published"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-black"
                              : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px] font-black"
                          }
                        >
                          {mod.status === "published" ? "Publicado" : "Rascunho"}
                        </Badge>
                      </div>

                      <p className="text-xs text-muted-foreground max-w-lg line-clamp-1">
                        {mod.summary || "Sem resumo cadastrado."}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      className="rounded-full text-xs font-bold"
                    >
                      <Link to={`/modulos/${mod.slug}` as any}>
                        <Eye className="size-3.5 mr-1.5" /> Aluno
                      </Link>
                    </Button>

                    <Button
                      asChild
                      size="sm"
                      className="rounded-full bg-primary/10 hover:bg-primary text-primary hover:text-white font-bold text-xs px-4 gap-1.5 shadow-none transition-all"
                    >
                      <Link to={`/admin/modules/${mod.id}/edit` as any}>
                        <Pencil className="size-3.5" /> Editar Módulo
                      </Link>
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

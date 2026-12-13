import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useModules } from "@/hooks/use-platform";
import { BookOpen, Plus, MoreVertical, Pencil, Archive, Eye, Loader2, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useServerFn } from "@tanstack/react-start";
import { updateModule } from "@/lib/cms.functions";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@/lib/queries";
import { toast } from "sonner";
import { useState } from "react";
import { CmsBreadcrumb } from "@/components/admin/CmsBreadcrumb";
import { CmsSidebar } from "@/components/admin/CmsSidebar";

export const Route = createFileRoute("/_authenticated/admin/modules/")({
  head: () => ({
    meta: [
      { title: "Módulos Educacionais — S.O.S Saber Admin" },
      { name: "description", content: "Gerenciamento de módulos e tópicos do S.O.S Saber." },
    ],
  }),
  component: AdminModulesList,
});

function AdminModulesList() {
  const { data: modules, isLoading } = useModules(true);
  const updateFn = useServerFn(updateModule);
  const qc = useQueryClient();
  const [isArchiving, setIsArchiving] = useState<string | null>(null);

  const handleArchive = async (id: string) => {
    setIsArchiving(id);
    try {
      await updateFn({
        data: {
          id,
          updates: { status: "archived" },
          summary: "Arquivou módulo",
        },
      });
      toast.success("Módulo arquivado com sucesso.");
      qc.invalidateQueries({ queryKey: qk.modules(true) });
      qc.invalidateQueries({ queryKey: qk.history() });
    } catch (err: any) {
      toast.error("Erro ao arquivar módulo.");
    } finally {
      setIsArchiving(null);
    }
  };

  return (
    <div className="flex flex-1 h-full w-full overflow-hidden bg-background">
      {/* Left Tree Sidebar */}
      <CmsSidebar />

      {/* Main Area */}
      <div className="min-w-0 flex-1 overflow-y-auto p-4 pb-24 sm:p-8 sm:pb-24 lg:pb-8 space-y-8">
        <div className="space-y-4">
          <CmsBreadcrumb items={[{ label: "Gerenciamento de Módulos", active: true }]} />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground flex items-center gap-2.5">
                <BookOpen className="size-7 text-primary" /> Módulos da Plataforma
              </h1>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                Crie, ordene e configure a estrutura de módulos do curso de primeiros socorros.
              </p>
            </div>

            <Button className="rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-xs shadow-sm gap-2">
              <Plus className="size-4" /> Novo Módulo
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {isLoading ? (
            <div className="p-12 text-center text-muted-foreground font-semibold">
              Carregando módulos...
            </div>
          ) : modules?.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground text-xs font-semibold border border-dashed rounded-3xl">
              Nenhum módulo encontrado.
            </div>
          ) : (
            modules?.map((module, idx) => (
              <div
                key={module.id}
                className="group rounded-3xl border border-border/80 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card hover:border-primary/40 hover:shadow-md transition-all"
              >
                <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
                  <div className="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-black text-sm shrink-0">
                    M{idx + 1}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="font-extrabold text-foreground text-base group-hover:text-primary transition-colors">
                        {module.title}
                      </h3>
                      <Badge
                        variant="outline"
                        className={
                          module.status === "published"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-black"
                            : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px] font-black"
                        }
                      >
                        {module.status === "published" ? "Publicado" : "Rascunho"}
                      </Badge>
                    </div>

                    <p className="text-xs text-muted-foreground max-w-lg line-clamp-1">
                      {module.summary || "Sem resumo cadastrado."}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 self-end sm:gap-2 sm:self-center">
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="rounded-full text-xs font-bold"
                  >
                    <Link to={`/modulos/${module.slug}` as any}>
                      <Eye className="size-3.5 mr-1.5" /> Visualizar
                    </Link>
                  </Button>

                  <Button
                    asChild
                    size="sm"
                    className="rounded-full bg-primary/10 hover:bg-primary text-primary hover:text-white font-bold text-xs px-4 gap-1.5 shadow-none transition-all"
                  >
                    <Link to={`/admin/modules/${module.id}/edit` as any}>
                      <Pencil className="size-3.5" /> Editar
                    </Link>
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="rounded-full sm:size-8">
                        <MoreVertical className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-2xl w-40">
                      <DropdownMenuItem className="text-xs font-semibold">
                        Duplicar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-xs font-semibold text-destructive"
                        onClick={() => handleArchive(module.id)}
                        disabled={isArchiving === module.id}
                      >
                        {isArchiving === module.id ? (
                          <Loader2 className="size-3.5 mr-2 animate-spin" />
                        ) : (
                          <Archive className="size-3.5 mr-2" />
                        )}
                        Arquivar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

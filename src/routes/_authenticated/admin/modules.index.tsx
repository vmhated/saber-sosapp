import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useModules } from "@/hooks/use-platform";
import { BookOpen, Plus, MoreVertical, Pencil, Archive, Eye, Loader2 } from "lucide-react";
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


export const Route = createFileRoute("/_authenticated/admin/modules/")({
  component: AdminModulesList,
});

function AdminModulesList() {
  const { data: modules, isLoading } = useModules(true);
  const updateFn = useServerFn(updateModule);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [isArchiving, setIsArchiving] = useState<string | null>(null);

  const handleArchive = async (id: string) => {
    setIsArchiving(id);
    try {
      await updateFn({ 
        data: { 
          id, 
          updates: { status: 'archived' },
          summary: "Arquivou módulo" 
        } 
      });
      toast.success("Módulo arquivado.");
      qc.invalidateQueries({ queryKey: qk.modules(true) });
      qc.invalidateQueries({ queryKey: qk.history() });
    } catch (err: any) {
      toast.error("Erro ao arquivar.");
    } finally {
      setIsArchiving(null);
    }
  };


  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold">Todos os Módulos</h2>
        <Button className="rounded-full bg-primary font-bold">
          <Plus className="mr-2 size-4" /> Novo Módulo
        </Button>
      </div>

      <div className="grid gap-4">
        {isLoading ? (
          <p className="text-center py-10 text-muted-foreground">Carregando módulos...</p>
        ) : (
          modules?.map((module) => (
            <div key={module.id} className="group soft-card border border-border p-6 flex items-center justify-between bg-card/40 hover:bg-card/60 transition-colors">
              <div className="flex items-center gap-6">
                <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                  <BookOpen className="size-6" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <h3 className="font-bold text-lg">{module.title}</h3>
                    <Badge variant={module.status === "published" ? "default" : "secondary"}>
                      {module.status === "published" ? "Publicado" : "Rascunho"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground max-w-md line-clamp-1">{module.summary || "Sem resumo."}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" size="icon" className="rounded-full">
                  <Link to={`/modulos/${module.slug}` as any}>
                    <Eye className="size-4" />
                  </Link>
                </Button>
                <Button asChild variant="ghost" size="icon" className="rounded-full">
                  <Link to={`/admin/modules/${module.id}/edit` as any}>
                    <Pencil className="size-4" />
                  </Link>
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full">
                      <MoreVertical className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>Duplicar</DropdownMenuItem>
                    <DropdownMenuItem 
                      className="text-destructive" 
                      onClick={() => handleArchive(module.id)}
                      disabled={isArchiving === module.id}
                    >
                      {isArchiving === module.id ? <Loader2 className="size-4 mr-2 animate-spin" /> : <Archive className="size-4 mr-2" />}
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
  );
}

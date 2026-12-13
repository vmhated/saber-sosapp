import { createFileRoute } from "@tanstack/react-router";
import { useHistory } from "@/hooks/use-platform";
import { User, Clock, FileEdit, ArrowLeftRight, RotateCcw, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/platform";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useServerFn } from "@tanstack/react-start";

import { restoreContentVersion } from "@/lib/cms.functions";
import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/admin/content/history")({
  head: () => ({
    meta: [{ title: "Histórico de Conteúdo — S.O.S Saber Admin" }],
  }),
  component: AdminHistoryPage,
});

function AdminHistoryPage() {
  const { data: history, isLoading } = useHistory();
  const restoreFn = useServerFn(restoreContentVersion);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const qc = useQueryClient();

  const handleRestore = async (id: string) => {
    setRestoringId(id);
    try {
      await restoreFn({ data: { historyId: id } });
      toast.success("Versão restaurada com sucesso!");
      qc.invalidateQueries({ queryKey: qk.history() });
      qc.invalidateQueries({ queryKey: qk.modules(true) });
    } catch (err: any) {
      toast.error(err.message || "Erro ao restaurar versão");
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-10 space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-xl font-bold">Histórico de Alterações</h1>
      </div>

      <div className="relative">
        <div className="absolute left-6 top-0 bottom-0 w-px bg-border/50 hidden md:block" />

        <div className="space-y-8">
          {isLoading ? (
            <p className="text-center py-10 text-muted-foreground">Carregando histórico...</p>
          ) : history && history.length > 0 ? (
            history.map((event: any) => (
              <div
                key={event.id}
                className="relative flex flex-col md:flex-row gap-6 md:items-start group"
              >
                {/* Timeline indicator */}
                <div className="absolute left-6 top-6 size-3 rounded-full bg-primary border-4 border-background ring-4 ring-primary/10 hidden md:block" />

                <div className="md:ml-12 flex-1 soft-card min-w-0 border border-border p-4 sm:p-6 bg-card/40 hover:bg-card/60 transition-all hover:translate-x-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="size-10 shrink-0 rounded-xl bg-accent flex items-center justify-center text-primary">
                        {event.change_type === "update" ? (
                          <FileEdit className="size-5" />
                        ) : event.change_type === "restore" ? (
                          <RotateCcw className="size-5" />
                        ) : (
                          <ArrowLeftRight className="size-5" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm">
                          {event.summary ||
                            `${event.change_type === "update" ? "Editou" : "Alterou"} ${event.entity_type}`}
                        </h4>
                        <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                          <span className="flex items-center gap-2">
                            <User className="size-3 shrink-0" />
                            {event.profiles?.full_name || "Desconhecido"}
                          </span>
                          <span className="hidden opacity-30 sm:inline">•</span>
                          <span className="flex items-center gap-2">
                            <Clock className="size-3 shrink-0" /> {formatDate(event.created_at)}
                          </span>
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full text-xs font-bold"
                      onClick={() => handleRestore(event.id)}
                      disabled={restoringId === event.id}
                    >
                      {restoringId === event.id ? (
                        <Loader2 className="size-3 mr-2 animate-spin" />
                      ) : (
                        <RotateCcw className="size-3 mr-2" />
                      )}
                      Restaurar Versão
                    </Button>
                  </div>

                  {event.entity_id && (
                    <div className="mt-4 pt-4 border-t border-border/40 flex items-center justify-between gap-3">
                      <p className="min-w-0 break-all text-[10px] text-muted-foreground uppercase font-bold tracking-widest">
                        {event.entity_type}: {event.entity_id}
                      </p>
                      <Badge variant="outline" className="text-[9px] uppercase font-bold px-2">
                        {event.change_type}
                      </Badge>
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p className="text-center py-20 text-muted-foreground">Nenhuma alteração registrada.</p>
          )}
        </div>
      </div>
    </div>
  );
}

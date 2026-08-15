import { createFileRoute } from "@tanstack/react-router";
import { useHistory } from "@/hooks/use-platform";
import { History, User, Clock, FileEdit, ArrowLeftRight, RotateCcw, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/platform";
import { Button } from "@/components/ui/button";
import { useServerFn } from "@tanstack/react-start";
import { restoreContentVersion } from "@/lib/cms.functions";
import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@/lib/queries";


export const Route = createFileRoute("/_authenticated/admin/content/history")({
  component: AdminHistoryPage,
});

function AdminHistoryPage() {
  const { data: history, isLoading } = useHistory();

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold">Histórico de Alterações</h2>
      </div>

      <div className="relative">
        <div className="absolute left-6 top-0 bottom-0 w-px bg-border/50 hidden md:block" />
        
        <div className="space-y-8">
          {isLoading ? (
            <p className="text-center py-10 text-muted-foreground">Carregando histórico...</p>
          ) : history && history.length > 0 ? (
            history.map((event: any) => (
              <div key={event.id} className="relative flex flex-col md:flex-row gap-6 md:items-start group">
                {/* Timeline indicator */}
                <div className="absolute left-6 top-6 size-3 rounded-full bg-primary border-4 border-background ring-4 ring-primary/10 hidden md:block" />
                
                <div className="md:ml-12 flex-1 soft-card border border-border p-6 bg-card/40 hover:bg-card/60 transition-all hover:translate-x-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="size-10 rounded-xl bg-accent flex items-center justify-center text-primary">
                        {event.change_type === 'update' ? <FileEdit className="size-5" /> : <ArrowLeftRight className="size-5" />}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm">
                          {event.summary || `${event.change_type === 'update' ? 'Editou' : 'Alterou'} ${event.entity_type}`}
                        </h4>
                        <p className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                          <User className="size-3" /> {event.profiles?.full_name || 'Desconhecido'} 
                          <span className="opacity-30">•</span> 
                          <Clock className="size-3" /> {formatDate(event.created_at)}
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="rounded-full text-xs font-bold">
                      Restaurar Versão
                    </Button>
                  </div>
                  
                  {event.entity_id && (
                    <div className="mt-4 pt-4 border-t border-border/40">
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Entidade ID: {event.entity_id}</p>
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

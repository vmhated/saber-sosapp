import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  History,
  ShieldCheck,
  Filter,
  UserCheck,
  UserX,
  Megaphone,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { getAdminAuditLogsFn } from "@/lib/admin-users.functions";
import { formatDate } from "@/lib/platform";

export const Route = createFileRoute("/_authenticated/admin/auditoria")({
  head: () => ({
    meta: [
      { title: "Auditoria Administrativa — S.O.S Saber Admin" },
      {
        name: "description",
        content: "Registro histórico e auditoria de ações administrativas na plataforma.",
      },
    ],
  }),
  component: AdminAuditoriaPage,
});

function AdminAuditoriaPage() {
  const [selectedAction, setSelectedAction] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-audit-logs", selectedAction, currentPage],
    queryFn: () =>
      getAdminAuditLogsFn({
        data: {
          action: selectedAction,
          page: currentPage,
          pageSize: 25,
        },
      }),
    staleTime: 10_000,
  });

  const getActionBadge = (action: string) => {
    switch (action) {
      case "ROLE_CHANGE":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30 flex items-center gap-1">
            <UserCheck className="size-3" /> Alteração de Cargo
          </span>
        );
      case "USER_SUSPENDED":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
            <Clock className="size-3" /> Suspensão
          </span>
        );
      case "USER_BANNED":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/30 flex items-center gap-1">
            <UserX className="size-3" /> Banimento
          </span>
        );
      case "USER_REACTIVATED":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
            <ShieldCheck className="size-3" /> Reativação
          </span>
        );
      case "NOTIFICATION_SENT":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 flex items-center gap-1">
            <Megaphone className="size-3" /> Notificação
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-stone-100 dark:bg-stone-800 text-stone-600">
            {action}
          </span>
        );
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
            <History className="size-6 shrink-0 text-primary" /> Registro de Auditoria
            Administrativa
          </h2>
          <p className="text-xs text-muted-foreground">
            Trilha de auditoria imutável de todas as ações de segurança, permissões e comunicação.
          </p>
        </div>

        {/* Action Filter */}
        <div className="flex items-center gap-2">
          <Filter className="size-4 shrink-0 text-muted-foreground" />
          <select
            value={selectedAction}
            onChange={(e) => {
              setSelectedAction(e.target.value);
              setCurrentPage(1);
            }}
            className="h-11 min-w-0 flex-1 px-3 text-xs font-semibold rounded-xl border border-border bg-card sm:h-9 sm:flex-none cms-select appearance-none focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">Todas as Ações</option>
            <option value="ROLE_CHANGE">Alteração de Cargo</option>
            <option value="USER_SUSPENDED">Suspensão</option>
            <option value="USER_BANNED">Banimento</option>
            <option value="USER_REACTIVATED">Reativação</option>
            <option value="NOTIFICATION_SENT">Notificação Enviada</option>
          </select>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="table-cards w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                <th className="py-3.5 px-4">Ação</th>
                <th className="py-3.5 px-4">Administrador</th>
                <th className="py-3.5 px-4">Usuário Alvo</th>
                <th className="py-3.5 px-4">Detalhes & Motivo</th>
                <th className="py-3.5 px-4 text-right">Data & Hora</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-muted-foreground font-semibold">
                    Carregando registros de auditoria...
                  </td>
                </tr>
              ) : data?.logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-muted-foreground font-semibold">
                    Nenhum registro de auditoria encontrado.
                  </td>
                </tr>
              ) : (
                data?.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3.5 px-4">{getActionBadge(log.action)}</td>

                    <td data-label="Administrador" className="py-3.5 px-4">
                      <span className="font-extrabold text-foreground flex items-center gap-1.5">
                        <User className="size-3.5 shrink-0 text-primary max-md:hidden" />{" "}
                        {log.actorName}
                      </span>
                    </td>

                    <td data-label="Usuário alvo" className="py-3.5 px-4 font-bold text-foreground">
                      {log.targetUserName || "Público Geral / Sistema"}
                    </td>

                    <td
                      data-label="Motivo"
                      className="py-3.5 px-4 text-muted-foreground leading-relaxed max-w-xs"
                    >
                      {log.reason ||
                        (log.newValue
                          ? JSON.stringify(log.newValue)
                          : "Sem observações adicionais")}
                    </td>

                    <td
                      data-label="Data e hora"
                      className="py-3.5 px-4 text-right text-muted-foreground font-mono text-[11px]"
                    >
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-border flex items-center justify-between gap-3 text-xs text-muted-foreground bg-muted/20">
          <span>
            Mostrando <strong>{data?.logs.length || 0}</strong> de{" "}
            <strong>{data?.totalCount || 0}</strong> registros
          </span>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1 || isLoading}
              className="size-11 shrink-0 p-0 rounded-full sm:size-8"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="whitespace-nowrap font-mono font-bold text-foreground">
              {currentPage} / {data?.totalPages || 1}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => p + 1)}
              disabled={currentPage >= (data?.totalPages || 1) || isLoading}
              className="size-11 shrink-0 p-0 rounded-full sm:size-8"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

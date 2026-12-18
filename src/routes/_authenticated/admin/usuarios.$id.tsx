import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  User,
  MapPin,
  Calendar,
  Clock,
  Award,
  BookOpen,
  FileText,
  Video,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Send,
  UserX,
  History,
  Sparkles,
  Lock,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getAdminUserDetailsFn } from "@/lib/admin-users.functions";
import { formatDate } from "@/lib/platform";
import { ChangeRoleModal } from "@/components/admin/ChangeRoleModal";
import { SuspendBanModal } from "@/components/admin/SuspendBanModal";
import { SendNotificationModal } from "@/components/admin/SendNotificationModal";

export const Route = createFileRoute("/_authenticated/admin/usuarios/$id")({
  head: () => ({
    meta: [
      { title: "Perfil do Usuário — S.O.S Saber Admin" },
      {
        name: "description",
        content: "Perfil administrativo detalhado e progresso acadêmico do usuário.",
      },
    ],
  }),
  component: AdminUserDetailPage,
});

function AdminUserDetailPage() {
  const { id } = Route.useParams();
  // The signed-in admin, so this screen hides role/status actions on their own profile.
  const { user: authUser } = useAuth();

  // Modals state
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [statusModalState, setStatusModalState] = useState<"suspend" | "ban" | "reactivate" | null>(
    null,
  );
  const [notifModalOpen, setNotifModalOpen] = useState(false);

  // Fetch full user details from server
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin-user-details", id],
    queryFn: () => getAdminUserDetailsFn({ data: { userId: id } }),
    staleTime: 10_000,
  });

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-muted-foreground text-sm font-semibold">
          Carregando detalhes do usuário...
        </p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-8 rounded-3xl bg-card border border-destructive/30 text-center space-y-4">
        <AlertTriangle className="size-10 text-destructive mx-auto" />
        <h3 className="text-lg font-bold text-foreground">Usuário não encontrado</h3>
        <p className="text-xs text-muted-foreground">
          {(error as any)?.message || "Não foi possível carregar as informações."}
        </p>
        <Button asChild variant="outline" className="rounded-full">
          <Link to="/admin/usuarios">
            <ArrowLeft className="mr-2 size-4" /> Voltar para Lista
          </Link>
        </Button>
      </div>
    );
  }

  const { user, stats, modulesProgress, certificates, auditLogs } = data;

  const isBanned = user.status === "banned";
  const isSuspended = user.status === "suspended";

  return (
    <div className="space-y-8">
      {/* Top Breadcrumb & Return */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="rounded-full text-xs font-semibold gap-1 text-muted-foreground hover:text-foreground"
        >
          <Link to="/admin/usuarios">
            <ArrowLeft className="size-3.5" /> Voltar para Usuários
          </Link>
        </Button>

        <span className="break-all text-[10px] font-mono text-muted-foreground">
          UUID: {user.id}
        </span>
      </div>

      {/* 1. USER PROFILE HEADER CARD */}
      <div className="p-4 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col items-start gap-4 max-lg:min-w-0 sm:flex-row sm:items-center sm:gap-5">
            {/* Avatar Frame */}
            <div className="size-20 sm:size-24 rounded-3xl overflow-hidden bg-stone-900 border-2 border-border shadow-md shrink-0 flex items-center justify-center">
              {user.photo ? (
                <img src={user.photo} alt={user.name} className="size-full object-cover" />
              ) : (
                <span className="text-2xl font-black text-white">
                  {user.name.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            {/* Basic Info */}
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black min-w-0 break-words text-foreground tracking-tight sm:truncate">
                  {user.name}
                </h2>
                {user.isProtected && (
                  <span className="px-2.5 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-black uppercase tracking-wider border border-primary/30">
                    Conta Protegida
                  </span>
                )}
              </div>

              <p className="break-all text-xs text-muted-foreground font-mono">{user.email}</p>

              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground font-semibold">
                <span className="flex items-center gap-1">
                  <MapPin className="size-3.5 text-primary" /> {user.city}
                </span>
                <span className="hidden sm:inline">•</span>
                <span className="flex items-center gap-1">
                  <Calendar className="size-3.5" /> Cadastrado em {formatDate(user.createdAt)}
                </span>
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setNotifModalOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 h-11 px-4 sm:h-9 border-border hover:bg-primary/5"
            >
              <Send className="size-3.5 text-primary" /> Notificação
            </Button>

            {!user.isProtected && user.id !== authUser?.id && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setRoleModalOpen(true)}
                  className="rounded-full text-xs font-bold gap-1.5 h-11 px-4 sm:h-9 border-border hover:bg-primary/5"
                >
                  <ShieldCheck className="size-3.5 text-purple-500" /> Alterar Cargo
                </Button>

                {isBanned || isSuspended ? (
                  <Button
                    size="sm"
                    onClick={() => setStatusModalState("reactivate")}
                    className="rounded-full text-xs font-bold gap-1.5 h-11 px-4 sm:h-9 bg-emerald-600 hover:bg-emerald-600/90 text-white"
                  >
                    <CheckCircle2 className="size-3.5" /> Reativar Conta
                  </Button>
                ) : (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setStatusModalState("suspend")}
                      className="rounded-full text-xs font-bold gap-1.5 h-11 px-4 sm:h-9 text-amber-600 border-amber-500/30 hover:bg-amber-500/10"
                    >
                      <Clock className="size-3.5" /> Suspender
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setStatusModalState("ban")}
                      className="rounded-full text-xs font-bold gap-1.5 h-11 px-4 sm:h-9 text-primary hover:bg-primary/10"
                    >
                      <UserX className="size-3.5" /> Banir
                    </Button>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Status Callout if Suspended or Banned */}
        {(isSuspended || isBanned) && (
          <div className="p-4 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-between text-xs text-primary">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" />
              <span>
                <strong>
                  Conta {isBanned ? "Banida Permanentemente" : "Suspensa Temporariamente"}
                </strong>
                {user.suspendedUntil && ` (até ${new Date(user.suspendedUntil).toLocaleString()})`}
                {user.banReason && ` • Motivo: ${user.banReason}`}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 2. ACTIVITY STATS SUMMARY GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-card border border-border/80 space-y-1">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <Clock className="size-3 shrink-0 text-primary" /> Tempo de Estudo
          </span>
          <span className="text-xl font-black text-foreground block">
            {stats.totalHoursFormatted}
          </span>
          <span className="text-[10px] text-muted-foreground">Em todas as aulas</span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 space-y-1">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <BookOpen className="size-3 shrink-0 text-blue-500" /> Módulos Concluídos
          </span>
          <span className="text-xl font-black text-foreground block">
            {stats.completedModulesCount} de {stats.totalModulesCount}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {stats.completedLessonsCount} aulas finalizadas
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 space-y-1">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <Award className="size-3 shrink-0 text-amber-500" /> Média Simulados
          </span>
          <span className="text-xl font-black text-foreground block">{stats.averageScore}%</span>
          <span className="text-[10px] text-muted-foreground">
            {stats.totalAttemptsCount} tentativas registradas
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 space-y-1">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="size-3 shrink-0 text-primary" /> Certificados
          </span>
          <span className="text-xl font-black text-foreground block">
            {stats.certificatesCount}
          </span>
          <span className="text-[10px] text-muted-foreground">Emitidos e autenticados</span>
        </div>
      </div>

      {/* 3. VISUAL EDUCATIONAL PROGRESS BREAKDOWN */}
      <div className="p-4 sm:p-6 rounded-3xl bg-card border border-border/80 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
            <BookOpen className="size-4 shrink-0 text-primary" /> Trilha de Aprendizagem & Módulos
          </h3>
          <span className="text-xs font-mono font-bold text-muted-foreground">
            {Math.round((stats.completedModulesCount / Math.max(stats.totalModulesCount, 1)) * 100)}
            % Formação Concluída
          </span>
        </div>

        <Progress
          value={Math.round(
            (stats.completedModulesCount / Math.max(stats.totalModulesCount, 1)) * 100,
          )}
          className="h-2"
        />

        <div className="grid gap-3 pt-2">
          {modulesProgress.map((m) => (
            <div
              key={m.id}
              className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                m.passed ? "bg-emerald-500/5 border-emerald-500/20" : "bg-muted/20 border-border"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`size-8 shrink-0 rounded-xl flex items-center justify-center font-black text-xs ${
                    m.passed
                      ? "bg-emerald-500/20 text-emerald-600"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {m.passed ? "✓" : m.orderIndex}
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-foreground">{m.title}</h4>
                  <p className="text-[11px] text-muted-foreground">
                    {m.completedLessonsCount} aulas finalizadas • {Math.floor(m.secondsSpent / 60)}{" "}
                    min estudados
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-auto text-xs">
                {m.bestScore > 0 && (
                  <span className="font-bold text-muted-foreground">
                    Simulado: <strong className="text-foreground">{m.bestScore}%</strong>
                  </span>
                )}
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    m.passed
                      ? "bg-emerald-500/15 text-emerald-600"
                      : "bg-stone-100 dark:bg-stone-800 text-stone-500"
                  }`}
                >
                  {m.passed ? "Aprovado" : "Pendente"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. AUDIT LOGS FOR THIS USER */}
      <div className="p-4 sm:p-6 rounded-3xl bg-card border border-border/80 space-y-4">
        <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
          <History className="size-4 text-primary" /> Histórico de Auditoria do Usuário
        </h3>

        {auditLogs.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">
            Nenhuma ação administrativa registrada para esta conta.
          </p>
        ) : (
          <div className="divide-y divide-border/50 text-xs">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="py-2.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="space-y-0.5">
                  <span className="font-bold text-foreground">{log.action}</span>
                  {log.reason && (
                    <p className="text-[11px] text-muted-foreground">Motivo: {log.reason}</p>
                  )}
                </div>
                <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                  {formatDate(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <ChangeRoleModal
        userId={user.id}
        userName={user.name}
        currentRole={user.role}
        open={roleModalOpen}
        onOpenChange={setRoleModalOpen}
      />

      {statusModalState && (
        <SuspendBanModal
          userId={user.id}
          userName={user.name}
          mode={statusModalState}
          open={!!statusModalState}
          onOpenChange={(open) => !open && setStatusModalState(null)}
        />
      )}

      <SendNotificationModal
        open={notifModalOpen}
        onOpenChange={setNotifModalOpen}
        targetType="individual"
        targetUserId={user.id}
        targetUserName={user.name}
      />
    </div>
  );
}

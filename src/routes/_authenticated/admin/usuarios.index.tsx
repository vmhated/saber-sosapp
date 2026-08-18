import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Users,
  UserCheck,
  UserX,
  ShieldAlert,
  Search,
  Filter,
  Send,
  Calendar,
  MapPin,
  Clock,
  Award,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreVertical,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  GraduationCap,
  SlidersHorizontal,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAdminUserMetricsFn, getAdminUsersListFn } from "@/lib/admin-users.functions";
import { formatDate } from "@/lib/platform";
import { ChangeRoleModal } from "@/components/admin/ChangeRoleModal";
import { SuspendBanModal } from "@/components/admin/SuspendBanModal";
import { SendNotificationModal } from "@/components/admin/SendNotificationModal";

export const Route = createFileRoute("/_authenticated/admin/usuarios/")({
  head: () => ({
    meta: [
      { title: "Gerenciamento de Usuários — S.O.S Saber Admin" },
      { name: "description", content: "Gerenciamento administrativo completo de usuários, cargos e acessos." },
    ],
  }),
  component: AdminUsuariosPage,
});

export function AdminUsuariosPage() {
  // Metric Period State
  const [metricPeriod, setMetricPeriod] = useState<"7d" | "30d" | "90d" | "1y" | "all">("30d");

  // Table Filters State
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedCity, setSelectedCity] = useState("all");
  const [selectedPeriod, setSelectedPeriod] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  // Modals state
  const [roleModalUser, setRoleModalUser] = useState<{ id: string; name: string; role: any } | null>(null);
  const [statusModalUser, setStatusModalUser] = useState<{ id: string; name: string; mode: "suspend" | "ban" | "reactivate" } | null>(null);
  const [bulkNotifyOpen, setBulkNotifyOpen] = useState(false);

  // Debounce search effect (400ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Fetch real-time metrics
  const { data: metrics, isLoading: metricsLoading } = useQuery({
    queryKey: ["admin-user-metrics", metricPeriod],
    queryFn: () => getAdminUserMetricsFn({ data: { period: metricPeriod } }),
    staleTime: 30_000,
  });

  // Fetch paginated users list with server-side filters
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ["admin-users-list", debouncedSearch, selectedRole, selectedStatus, selectedCity, selectedPeriod, currentPage],
    queryFn: () =>
      getAdminUsersListFn({
        data: {
          search: debouncedSearch,
          role: selectedRole,
          status: selectedStatus,
          city: selectedCity,
          period: selectedPeriod,
          page: currentPage,
          pageSize: 20,
        },
      }),
    staleTime: 10_000,
  });

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "super_admin":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#E53935]/15 text-[#E53935] border border-[#E53935]/30">Super Admin</span>;
      case "editor":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30">Admin</span>;
      case "moderator":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30">Moderador</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300">Aluno</span>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1"><span className="size-1.5 rounded-full bg-emerald-500" /> Ativo</span>;
      case "suspended":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1"><span className="size-1.5 rounded-full bg-amber-500" /> Suspenso</span>;
      case "banned":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#E53935]/15 text-[#E53935] border border-[#E53935]/30 flex items-center gap-1"><span className="size-1.5 rounded-full bg-[#E53935]" /> Banido</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-stone-100 text-stone-500">Inativo</span>;
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
            Gerenciamento de Usuários
          </h2>
          <p className="text-xs text-muted-foreground">
            Controle de contas, permissões, auditoria e métricas de desempenho em tempo real.
          </p>
        </div>

        {/* Period Selector for Metrics */}
        <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-full border border-border/60 self-start sm:self-auto">
          {[
            { id: "7d", label: "7 Dias" },
            { id: "30d", label: "30 Dias" },
            { id: "90d", label: "90 Dias" },
            { id: "1y", label: "1 Ano" },
            { id: "all", label: "Todos" },
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => setMetricPeriod(p.id as any)}
              className={`px-3 py-1 text-xs font-bold rounded-full transition-all ${
                metricPeriod === p.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. TOP METRIC CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-card border border-border/80 space-y-1 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Users className="size-3.5 text-primary" /> Total de Usuários
          </span>
          <span className="text-2xl font-black text-foreground block">
            {metricsLoading ? "..." : metrics?.totalUsers ?? 0}
          </span>
          <span className="text-[10px] text-muted-foreground font-semibold">
            {metricsLoading ? "" : `+${metrics?.newUsers ?? 0} no período`}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 space-y-1 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <UserCheck className="size-3.5 text-emerald-500" /> Usuários Ativos
          </span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 block">
            {metricsLoading ? "..." : metrics?.activeUsers ?? 0}
          </span>
          <span className="text-[10px] text-muted-foreground font-semibold">
            {metricsLoading ? "" : `${metrics?.inactiveUsers ?? 0} inativos`}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 space-y-1 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <GraduationCap className="size-3.5 text-blue-500" /> Alunos & Staff
          </span>
          <span className="text-2xl font-black text-foreground block">
            {metricsLoading ? "..." : metrics?.studentsCount ?? 0}
          </span>
          <span className="text-[10px] text-muted-foreground font-semibold">
            {metricsLoading ? "" : `${metrics?.moderatorsCount ?? 0} mod • ${metrics?.adminsCount ?? 0} adm`}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 space-y-1 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <ShieldAlert className="size-3.5 text-[#E53935]" /> Super Admins
          </span>
          <span className="text-2xl font-black text-[#E53935] block">
            {metricsLoading ? "..." : metrics?.superAdminsCount ?? 0}
          </span>
          <span className="text-[10px] text-muted-foreground font-semibold">Acesso irrestrito</span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 space-y-1 shadow-sm col-span-2 sm:col-span-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <UserX className="size-3.5 text-amber-500" /> Restrições
          </span>
          <span className="text-2xl font-black text-amber-600 dark:text-amber-400 block">
            {metricsLoading ? "..." : (metrics?.suspendedUsers ?? 0) + (metrics?.bannedUsers ?? 0)}
          </span>
          <span className="text-[10px] text-muted-foreground font-semibold">
            {metricsLoading ? "" : `${metrics?.suspendedUsers ?? 0} susp • ${metrics?.bannedUsers ?? 0} ban`}
          </span>
        </div>
      </div>

      {/* 2. ANALYTICS & DISTRIBUTIONS */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* City Distribution */}
        <div className="p-5 rounded-3xl bg-card border border-border/80 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <MapPin className="size-3.5 text-primary" /> Distribuição por Cidade
            </h4>
          </div>
          <div className="space-y-2 text-xs">
            {Object.entries(metrics?.cityCounts || { Graça: 0, Mucambo: 0, Pacujá: 0, Outra: 0 }).map(
              ([city, count]) => {
                const total = Math.max(metrics?.totalUsers || 1, 1);
                const percent = Math.round((count / total) * 100);
                return (
                  <div key={city} className="space-y-1">
                    <div className="flex justify-between font-bold text-[11px]">
                      <span>{city}</span>
                      <span className="text-muted-foreground">
                        {count} ({percent}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>

        {/* Academic Performance Metrics */}
        <div className="p-5 rounded-3xl bg-card border border-border/80 space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <Award className="size-3.5 text-amber-500" /> Desempenho Educacional
          </h4>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-2xl bg-muted/40 space-y-0.5">
              <span className="text-[10px] text-muted-foreground uppercase font-bold">Média Simulados</span>
              <span className="text-lg font-black text-foreground block">{metrics?.avgScore ?? 88}%</span>
            </div>
            <div className="p-3 rounded-2xl bg-muted/40 space-y-0.5">
              <span className="text-[10px] text-muted-foreground uppercase font-bold">Certificados</span>
              <span className="text-lg font-black text-foreground block">{metrics?.totalCertificates ?? 0}</span>
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-muted/40 flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-semibold">Tempo médio de estudo:</span>
            <span className="font-extrabold text-foreground">{metrics?.avgStudyMinutes ?? 45} min / aluno</span>
          </div>
        </div>

        {/* Role Distribution Bar */}
        <div className="p-5 rounded-3xl bg-card border border-border/80 space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-primary" /> Hierarquia de Cargos
          </h4>
          <div className="space-y-2.5 pt-1 text-xs">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-stone-600 dark:text-stone-300">Alunos</span>
              <span className="font-extrabold">{metrics?.studentsCount ?? 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-blue-600 dark:text-blue-400">Moderadores</span>
              <span className="font-extrabold">{metrics?.moderatorsCount ?? 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-purple-600 dark:text-purple-400">Admins (CMS)</span>
              <span className="font-extrabold">{metrics?.adminsCount ?? 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-[#E53935]">Super Admins</span>
              <span className="font-extrabold">{metrics?.superAdminsCount ?? 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. SEARCH & COMBINED MULTI-FILTER BAR */}
      <div className="space-y-4">
        <div className="p-4 rounded-3xl bg-card border border-border/80 space-y-3 shadow-sm">
          <div className="flex flex-col md:flex-row items-center gap-3">
            {/* Search Input with Icon */}
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, e-mail, cidade ou ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 text-xs rounded-2xl h-10 border-border"
              />
            </div>

            {/* Quick Notify Selection Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBulkNotifyOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 h-10 px-4 shrink-0 border-border hover:bg-primary/5 hover:border-primary/40"
            >
              <Send className="size-3.5 text-primary" /> Notificar Filtro ({usersData?.totalCount ?? 0})
            </Button>
          </div>

          {/* Filter Selects Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-border/50">
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                Cargo
              </label>
              <select
                value={selectedRole}
                onChange={(e) => {
                  setSelectedRole(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-8 px-2.5 text-xs font-semibold rounded-xl border border-border bg-background appearance-none"
              >
                <option value="all">Todos os Cargos</option>
                <option value="student">Aluno</option>
                <option value="moderator">Moderador</option>
                <option value="editor">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                Status
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-8 px-2.5 text-xs font-semibold rounded-xl border border-border bg-background appearance-none"
              >
                <option value="all">Todos os Status</option>
                <option value="active">Ativo</option>
                <option value="inactive">Inativo</option>
                <option value="suspended">Suspenso</option>
                <option value="banned">Banido</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                Cidade
              </label>
              <select
                value={selectedCity}
                onChange={(e) => {
                  setSelectedCity(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-8 px-2.5 text-xs font-semibold rounded-xl border border-border bg-background appearance-none"
              >
                <option value="all">Todas as Cidades</option>
                <option value="Graça">Graça</option>
                <option value="Mucambo">Mucambo</option>
                <option value="Pacujá">Pacujá</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                Cadastro
              </label>
              <select
                value={selectedPeriod}
                onChange={(e) => {
                  setSelectedPeriod(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-8 px-2.5 text-xs font-semibold rounded-xl border border-border bg-background appearance-none"
              >
                <option value="all">Todo o Período</option>
                <option value="today">Hoje</option>
                <option value="7d">Últimos 7 dias</option>
                <option value="30d">Últimos 30 dias</option>
                <option value="90d">Últimos 90 dias</option>
                <option value="1y">Último 1 ano</option>
              </select>
            </div>
          </div>
        </div>

        {/* 4. USER LIST TABLE */}
        <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                  <th className="py-3.5 px-4">Usuário</th>
                  <th className="py-3.5 px-4">Cidade</th>
                  <th className="py-3.5 px-4">Cargo</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Cadastro</th>
                  <th className="py-3.5 px-4">Último Acesso</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {usersLoading ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-muted-foreground font-semibold">
                      Carregando usuários...
                    </td>
                  </tr>
                ) : usersData?.users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-muted-foreground font-semibold">
                      Nenhum usuário encontrado com os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  usersData?.users.map((u) => (
                    <tr key={u.id} className="hover:bg-muted/20 transition-colors group">
                      {/* Name & Photo */}
                      <td className="py-3.5 px-4">
                        <Link
                          to="/admin/usuarios/$id"
                          params={{ id: u.id }}
                          className="flex items-center gap-3 group-hover:text-primary transition-colors"
                        >
                          <div className="size-9 rounded-xl overflow-hidden bg-stone-900 flex items-center justify-center shrink-0 border border-border">
                            {u.photo ? (
                              <img src={u.photo} alt={u.name} className="size-full object-cover" />
                            ) : (
                              <span className="text-[10px] font-black text-white">
                                {u.name.slice(0, 2).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="font-extrabold text-foreground block truncate max-w-[180px]">
                              {u.name}
                            </span>
                            <span className="text-[11px] text-muted-foreground block truncate max-w-[180px]">
                              {u.email}
                            </span>
                          </div>
                        </Link>
                      </td>

                      {/* City */}
                      <td className="py-3.5 px-4 font-semibold text-muted-foreground">
                        {u.city}
                      </td>

                      {/* Role */}
                      <td className="py-3.5 px-4">
                        {getRoleBadge(u.role)}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {getStatusBadge(u.status)}
                      </td>

                      {/* Created At */}
                      <td className="py-3.5 px-4 text-muted-foreground font-mono text-[11px]">
                        {formatDate(u.createdAt)}
                      </td>

                      {/* Last Seen At */}
                      <td className="py-3.5 px-4 text-muted-foreground font-mono text-[11px]">
                        {formatDate(u.lastSeenAt)}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            className="rounded-full text-xs font-semibold h-7 px-3 gap-1"
                          >
                            <Link to="/admin/usuarios/$id" params={{ id: u.id }}>
                              <Eye className="size-3.5" /> Detalhes
                            </Link>
                          </Button>

                          {!u.isProtected && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setRoleModalUser({ id: u.id, name: u.name, role: u.role })}
                                className="rounded-full text-[11px] font-bold h-7 px-2.5 border-border"
                              >
                                Cargo
                              </Button>

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  setStatusModalUser({
                                    id: u.id,
                                    name: u.name,
                                    mode: u.status === "active" ? "suspend" : "reactivate",
                                  })
                                }
                                className={`rounded-full text-[11px] font-bold h-7 px-2.5 ${
                                  u.status === "active"
                                    ? "text-amber-600 hover:bg-amber-500/10"
                                    : "text-emerald-600 hover:bg-emerald-500/10"
                                }`}
                              >
                                {u.status === "active" ? "Suspender" : "Reativar"}
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Bar */}
          <div className="px-5 py-3.5 border-t border-border flex items-center justify-between text-xs text-muted-foreground bg-muted/20">
            <span>
              Mostrando <strong>{usersData?.users.length || 0}</strong> de{" "}
              <strong>{usersData?.totalCount || 0}</strong> usuários
            </span>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1 || usersLoading}
                className="size-8 p-0 rounded-full"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <span className="font-mono font-bold text-foreground">
                {currentPage} / {usersData?.totalPages || 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => p + 1)}
                disabled={currentPage >= (usersData?.totalPages || 1) || usersLoading}
                className="size-8 p-0 rounded-full"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Role Modification Modal */}
      {roleModalUser && (
        <ChangeRoleModal
          userId={roleModalUser.id}
          userName={roleModalUser.name}
          currentRole={roleModalUser.role}
          open={!!roleModalUser}
          onOpenChange={(open) => !open && setRoleModalUser(null)}
        />
      )}

      {/* Suspend / Ban / Reactivate Modal */}
      {statusModalUser && (
        <SuspendBanModal
          userId={statusModalUser.id}
          userName={statusModalUser.name}
          mode={statusModalUser.mode}
          open={!!statusModalUser}
          onOpenChange={(open) => !open && setStatusModalUser(null)}
        />
      )}

      {/* Bulk / Filtered Notification Modal */}
      <SendNotificationModal
        open={bulkNotifyOpen}
        onOpenChange={setBulkNotifyOpen}
        targetType="filtered"
        targetRole={selectedRole}
        targetCity={selectedCity}
        targetStatus={selectedStatus}
        recipientCount={usersData?.totalCount}
      />
    </div>
  );
}

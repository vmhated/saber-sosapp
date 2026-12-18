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
  RotateCcw,
  AlertTriangle,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAdminUserMetricsFn, getAdminUsersListFn } from "@/lib/admin-users.functions";
import { formatDate } from "@/lib/platform";
import { ChangeRoleModal } from "@/components/admin/ChangeRoleModal";
import { SuspendBanModal } from "@/components/admin/SuspendBanModal";
import { SendNotificationModal } from "@/components/admin/SendNotificationModal";
import { previewWelcomeBeta } from "@/components/WelcomeBeta";

export const Route = createFileRoute("/_authenticated/admin/usuarios/")({
  head: () => ({
    meta: [
      { title: "Gerenciamento de Usuários — S.O.S Saber Admin" },
      {
        name: "description",
        content: "Gerenciamento administrativo completo de usuários, cargos e acessos.",
      },
    ],
  }),
  component: AdminUsuariosPage,
});

function AdminUsuariosPage() {
  // The signed-in admin, so the list never offers role/status actions on their own row.
  const { user } = useAuth();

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
  const [roleModalUser, setRoleModalUser] = useState<{
    id: string;
    name: string;
    role: any;
  } | null>(null);
  const [statusModalUser, setStatusModalUser] = useState<{
    id: string;
    name: string;
    mode: "suspend" | "ban" | "reactivate";
  } | null>(null);
  const [bulkNotifyOpen, setBulkNotifyOpen] = useState(false);

  // Debounce search effect (400ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const hasActiveFilters =
    debouncedSearch.trim() !== "" ||
    selectedRole !== "all" ||
    selectedStatus !== "all" ||
    selectedCity !== "all" ||
    selectedPeriod !== "all";

  const clearFilters = () => {
    setSearchTerm("");
    setDebouncedSearch("");
    setSelectedRole("all");
    setSelectedStatus("all");
    setSelectedCity("all");
    setSelectedPeriod("all");
    setCurrentPage(1);
  };

  // Fetch real-time metrics
  const { data: metrics, isLoading: metricsLoading } = useQuery({
    queryKey: ["admin-user-metrics", metricPeriod],
    queryFn: () => getAdminUserMetricsFn({ data: { period: metricPeriod } }),
    staleTime: 30_000,
  });

  // Fetch paginated users list with server-side filters
  const {
    data: usersData,
    isLoading: usersLoading,
    isError,
    error,
    refetch: refetchUsers,
  } = useQuery({
    queryKey: [
      "admin-users-list",
      debouncedSearch,
      selectedRole,
      selectedStatus,
      selectedCity,
      selectedPeriod,
      currentPage,
    ],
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
        return (
          <span className="whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/30">
            Super Admin
          </span>
        );
      case "editor":
        return (
          <span className="whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30">
            Admin
          </span>
        );
      case "tester":
        return (
          <span className="whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
            Testador
          </span>
        );
      case "moderator":
        return (
          <span className="whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30">
            Moderador
          </span>
        );
      default:
        return (
          <span className="whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300">
            Aluno
          </span>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "suspended":
        return (
          <span className="whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
            Suspenso
          </span>
        );
      case "banned":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-primary/15 text-primary border border-primary/30">
            Banido
          </span>
        );
      case "inactive":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-stone-100 dark:bg-stone-800 text-stone-500">
            Inativo
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
            Ativo
          </span>
        );
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Bar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
            <Users className="size-6 shrink-0 text-primary" /> Gerenciamento Administrativo de
            Usuários
          </h2>
          <p className="text-xs text-muted-foreground">
            Controle completo de perfis reais, cargos, permissões e sanções operacionais.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <Button
            size="sm"
            onClick={() => setBulkNotifyOpen(true)}
            className="rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-xs shadow-md gap-1.5"
          >
            <Send className="size-3.5" /> Notificação em Massa
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => previewWelcomeBeta()}
            title="Exibir a animação de boas-vindas (prévia, não afeta usuários)"
            className="rounded-full font-bold text-xs gap-1.5"
          >
            <Sparkles className="size-3.5" /> Testar Boas-vindas
          </Button>

          <select
            value={metricPeriod}
            onChange={(e) => setMetricPeriod(e.target.value as any)}
            className="h-11 px-4 text-xs font-semibold rounded-full border border-border bg-card sm:h-9 sm:px-3 cms-select appearance-none focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="7d">Últimos 7 dias</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="90d">Últimos 90 dias</option>
            <option value="1y">Último ano</option>
            <option value="all">Todo o período</option>
          </select>
        </div>
      </div>

      {/* 1. OVERVIEW METRICS CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-sm space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center justify-between gap-2">
            Total Usuários <Users className="size-3.5 text-primary" />
          </span>
          <span className="text-2xl font-black text-foreground block">
            {metricsLoading ? "..." : metrics?.totalUsers || 0}
          </span>
          <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5">
            <TrendingUp className="size-3" /> +{metrics?.newUsers || 0} no período
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-sm space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center justify-between gap-2">
            Alunos Ativos <UserCheck className="size-3.5 text-emerald-500" />
          </span>
          <span className="text-2xl font-black text-foreground block">
            {metricsLoading ? "..." : metrics?.activeUsers || 0}
          </span>
          <span className="text-[10px] text-muted-foreground">Em dia com estudos</span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-sm space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center justify-between gap-2">
            Suspensos <Clock className="size-3.5 text-amber-500" />
          </span>
          <span className="text-2xl font-black text-foreground block">
            {metricsLoading ? "..." : metrics?.suspendedUsers || 0}
          </span>
          <span className="text-[10px] text-amber-600 font-bold">Temporário</span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-sm space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center justify-between gap-2">
            Banidos <UserX className="size-3.5 text-primary" />
          </span>
          <span className="text-2xl font-black text-foreground block">
            {metricsLoading ? "..." : metrics?.bannedUsers || 0}
          </span>
          <span className="text-[10px] text-primary font-bold">Permanente</span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-sm space-y-1 col-span-2 sm:col-span-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center justify-between gap-2">
            Média Geral <Award className="size-3.5 text-purple-500" />
          </span>
          <span className="text-2xl font-black text-foreground block">
            {metricsLoading ? "..." : `${metrics?.avgScore || 0}%`}
          </span>
          <span className="text-[10px] text-muted-foreground">Desempenho simulados</span>
        </div>
      </div>

      {/* 2. DISTRIBUTION BREAKDOWN CHARTS */}
      <div className="grid sm:grid-cols-3 gap-4">
        {/* City Breakdown */}
        <div className="p-5 rounded-3xl bg-card border border-border/80 shadow-sm space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <MapPin className="size-3.5 text-primary" /> Alunos por Cidade
          </h4>
          <div className="space-y-2 text-xs">
            {Object.entries(metrics?.cityCounts || { Graça: 0, Mucambo: 0, Pacujá: 0 }).map(
              ([cidade, qtd]) => {
                const total = Math.max(metrics?.totalUsers || 1, 1);
                const pct = Math.round((qtd / total) * 100);
                return (
                  <div key={cidade} className="space-y-1">
                    <div className="flex justify-between font-bold text-foreground text-[11px]">
                      <span>{cidade}</span>
                      <span>
                        {qtd} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              },
            )}
          </div>
        </div>

        {/* Roles Breakdown */}
        <div className="p-5 rounded-3xl bg-card border border-border/80 shadow-sm space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-purple-500" /> Distribuição de Cargos
          </h4>
          <div className="grid grid-cols-2 gap-2 text-xs font-bold">
            <div className="p-2.5 rounded-2xl bg-muted/30 border border-border space-y-0.5">
              <span className="text-[10px] text-muted-foreground block">Alunos</span>
              <span className="text-base font-black text-foreground">
                {metrics?.studentsCount || 0}
              </span>
            </div>
            <div className="p-2.5 rounded-2xl bg-muted/30 border border-border space-y-0.5">
              <span className="text-[10px] text-muted-foreground block">Moderadores</span>
              <span className="text-base font-black text-foreground">
                {metrics?.moderatorsCount || 0}
              </span>
            </div>
            <div className="p-2.5 rounded-2xl bg-muted/30 border border-border space-y-0.5">
              <span className="text-[10px] text-muted-foreground block">Admins</span>
              <span className="text-base font-black text-foreground">
                {metrics?.adminsCount || 0}
              </span>
            </div>
            <div className="p-2.5 rounded-2xl bg-muted/30 border border-border space-y-0.5">
              <span className="text-[10px] text-muted-foreground block">Super Admins</span>
              <span className="text-base font-black text-foreground">
                {metrics?.superAdminsCount ?? 0}
              </span>
            </div>
          </div>
        </div>

        {/* Academic Engagement */}
        <div className="p-5 rounded-3xl bg-card border border-border/80 shadow-sm space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <GraduationCap className="size-3.5 text-amber-500" /> Engajamento Acadêmico
          </h4>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between items-center p-2 rounded-xl bg-muted/20">
              <span className="font-semibold text-muted-foreground">Tempo Médio Estudo:</span>
              <span className="font-black text-foreground">
                {metrics?.avgStudyMinutes || 0} min
              </span>
            </div>
            <div className="flex justify-between items-center p-2 rounded-xl bg-muted/20">
              <span className="font-semibold text-muted-foreground">Certificados Emitidos:</span>
              <span className="font-black text-foreground">{metrics?.totalCertificates || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. FILTERS & SEARCH BAR */}
      <div className="p-4 rounded-3xl bg-card border border-border/80 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, e-mail, cidade ou ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-11 pl-9 text-xs rounded-2xl sm:h-9"
            />
          </div>

          {/* Filter Selects */}
          <div className="grid w-full grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center md:w-auto">
            <select
              value={selectedRole}
              onChange={(e) => {
                setSelectedRole(e.target.value);
                setCurrentPage(1);
              }}
              className="h-11 min-w-0 px-4 text-xs font-semibold rounded-full border border-border bg-background cms-select appearance-none sm:h-9 sm:px-3"
            >
              <option value="all">Todos os Cargos</option>
              <option value="student">Alunos</option>
              <option value="moderator">Moderadores</option>
              <option value="editor">Admins</option>
              <option value="super_admin">Super Admins</option>
              <option value="tester">Testadores</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="h-11 min-w-0 px-4 text-xs font-semibold rounded-full border border-border bg-background cms-select appearance-none sm:h-9 sm:px-3"
            >
              <option value="all">Todos os Status</option>
              <option value="active">Ativos</option>
              <option value="suspended">Suspensos</option>
              <option value="banned">Banidos</option>
              <option value="inactive">Inativos</option>
            </select>

            <select
              value={selectedCity}
              onChange={(e) => {
                setSelectedCity(e.target.value);
                setCurrentPage(1);
              }}
              className="h-11 min-w-0 px-4 text-xs font-semibold rounded-full border border-border bg-background cms-select appearance-none sm:h-9 sm:px-3"
            >
              <option value="all">Todas as Cidades</option>
              <option value="Graça">Graça</option>
              <option value="Mucambo">Mucambo</option>
              <option value="Pacujá">Pacujá</option>
            </select>

            <select
              value={selectedPeriod}
              onChange={(e) => {
                setSelectedPeriod(e.target.value);
                setCurrentPage(1);
              }}
              className="h-11 min-w-0 px-4 text-xs font-semibold rounded-full border border-border bg-background cms-select appearance-none sm:h-9 sm:px-3"
            >
              <option value="all">Todo o Cadastro</option>
              <option value="today">Hoje</option>
              <option value="7d">Últimos 7 dias</option>
              <option value="30d">Últimos 30 dias</option>
              <option value="90d">Últimos 90 dias</option>
              <option value="1y">Último ano</option>
            </select>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-9 px-3 rounded-full text-xs text-muted-foreground hover:text-foreground gap-1"
              >
                <RotateCcw className="size-3" /> Limpar
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* 4. REAL USERS LIST TABLE */}
      <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="table-cards w-full text-left text-xs border-collapse">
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
              ) : isError ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center space-y-3">
                    <AlertTriangle className="size-8 text-primary mx-auto" />
                    <p className="text-xs font-bold text-foreground">
                      {(error as any)?.message?.includes("Acesso negado")
                        ? "Você não possui permissão para visualizar estes usuários."
                        : "Não foi possível carregar os usuários."}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      {(error as any)?.message}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => refetchUsers()}
                      className="rounded-full text-xs gap-1.5 mt-2"
                    >
                      <RotateCcw className="size-3" /> Tentar novamente
                    </Button>
                  </td>
                </tr>
              ) : usersData?.users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center space-y-3">
                    <Users className="size-8 text-muted-foreground mx-auto" />
                    <p className="text-xs font-bold text-foreground">
                      {hasActiveFilters
                        ? "Nenhum usuário corresponde aos filtros selecionados."
                        : "Nenhum usuário cadastrado."}
                    </p>
                    {hasActiveFilters && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearFilters}
                        className="rounded-full text-xs"
                      >
                        Limpar Filtros
                      </Button>
                    )}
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
                          <span className="font-extrabold text-foreground block truncate md:max-w-[180px]">
                            {u.name}
                          </span>
                          <span className="text-[11px] text-muted-foreground block truncate md:max-w-[180px]">
                            {u.email}
                          </span>
                        </div>
                      </Link>
                    </td>

                    {/* City */}
                    <td
                      data-label="Cidade"
                      className="py-3.5 px-4 font-semibold text-muted-foreground"
                    >
                      {u.city || "Não informado"}
                    </td>

                    {/* Role */}
                    <td data-label="Cargo" className="py-3.5 px-4">
                      {getRoleBadge(u.role)}
                    </td>

                    {/* Status */}
                    <td data-label="Status" className="py-3.5 px-4">
                      {getStatusBadge(u.status)}
                    </td>

                    {/* Created At */}
                    <td
                      data-label="Cadastro"
                      className="py-3.5 px-4 text-muted-foreground font-mono text-[11px]"
                    >
                      {formatDate(u.createdAt)}
                    </td>

                    {/* Last Seen At */}
                    <td
                      data-label="Último acesso"
                      className="py-3.5 px-4 text-muted-foreground font-mono text-[11px]"
                    >
                      {u.lastSeenAt ? formatDate(u.lastSeenAt) : "Nunca"}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex flex-wrap items-center gap-1.5 max-md:pt-2 md:flex-nowrap md:justify-end">
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          className="rounded-full text-xs font-semibold h-11 border border-border px-3 gap-1 md:h-7 md:border-0"
                        >
                          <Link to="/admin/usuarios/$id" params={{ id: u.id }}>
                            <Eye className="size-3.5" /> Detalhes
                          </Link>
                        </Button>

                        {!u.isProtected && u.id !== user?.id && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setRoleModalUser({ id: u.id, name: u.name, role: u.role })
                              }
                              className="rounded-full text-[11px] font-bold h-11 px-4 border-border md:h-7 md:px-2.5"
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
                                  mode:
                                    u.status === "suspended" || u.status === "banned"
                                      ? "reactivate"
                                      : "suspend",
                                })
                              }
                              className={`rounded-full text-[11px] font-bold h-11 px-4 md:h-7 md:px-2.5 ${
                                u.status === "suspended" || u.status === "banned"
                                  ? "text-emerald-600 hover:bg-emerald-500/10"
                                  : "text-amber-600 hover:bg-amber-500/10"
                              }`}
                            >
                              {u.status === "suspended" || u.status === "banned"
                                ? "Reativar"
                                : "Status"}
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

        {/* Pagination Controls */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-border flex items-center justify-between gap-3 text-xs text-muted-foreground bg-muted/20">
          {(() => {
            const total = usersData?.totalCount || 0;
            const pageSize = usersData?.pageSize || 20;
            const page = usersData?.page || 1;
            const fromIndex = total === 0 ? 0 : (page - 1) * pageSize + 1;
            const toIndex = Math.min(page * pageSize, total);
            return (
              <span>
                Mostrando{" "}
                <strong>
                  {fromIndex}–{toIndex}
                </strong>{" "}
                de <strong>{total}</strong> usuários
              </span>
            );
          })()}

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1 || usersLoading}
              className="size-11 shrink-0 p-0 rounded-full sm:size-8"
            >
              <ChevronLeft className="size-4" />
            </Button>

            <span className="whitespace-nowrap font-mono font-bold text-foreground">
              {currentPage} / {usersData?.totalPages || 1}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => p + 1)}
              disabled={currentPage >= (usersData?.totalPages || 1) || usersLoading}
              className="size-11 shrink-0 p-0 rounded-full sm:size-8"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {roleModalUser && (
        <ChangeRoleModal
          userId={roleModalUser.id}
          userName={roleModalUser.name}
          currentRole={roleModalUser.role}
          open={!!roleModalUser}
          onOpenChange={(open) => !open && setRoleModalUser(null)}
        />
      )}

      {statusModalUser && (
        <SuspendBanModal
          userId={statusModalUser.id}
          userName={statusModalUser.name}
          mode={statusModalUser.mode}
          open={!!statusModalUser}
          onOpenChange={(open) => !open && setStatusModalUser(null)}
        />
      )}

      <SendNotificationModal
        open={bulkNotifyOpen}
        onOpenChange={setBulkNotifyOpen}
        targetType="filtered"
        targetRole={selectedRole}
        targetCity={selectedCity}
        targetStatus={selectedStatus}
      />
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  FileText,
  Layers,
  Users,
  Megaphone,
  UserPlus,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Sliders,
  Search,
  CheckCircle2,
  TrendingUp,
  Award,
  BookOpen,
} from "lucide-react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { getAdminUserMetricsFn } from "@/lib/admin-users.functions";
import { useRole } from "@/hooks/use-platform";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({
    meta: [
      { title: "Central de Gestão & CMS — S.O.S Saber Admin" },
      {
        name: "description",
        content: "Hub central de controle e serviços administrativos do S.O.S Saber.",
      },
    ],
  }),
  component: AdminHubPage,
});

interface ServiceCard {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: any;
  badge: string;
  color: string;
  gradient: string;
  glowColor: string;
  superAdminOnly?: boolean;
}

function AdminHubPage() {
  const { isSuperAdmin } = useRole();
  const [search, setSearch] = useState("");

  const { data: metrics, isLoading: loadingMetrics } = useQuery({
    queryKey: ["admin-user-metrics", "30d"],
    queryFn: () => getAdminUserMetricsFn({ data: { period: "30d" } }),
  });

  const services: ServiceCard[] = [
    {
      id: "content",
      title: "CMS Educacional",
      description:
        "Gestão completa de conteúdos, artigos teóricos, materiais de emergência e manuais técnicos.",
      href: "/admin/content",
      icon: FileText,
      badge: "Conteúdo & Leitura",
      color: "text-emerald-500",
      gradient: "from-emerald-500/20 via-emerald-500/10 to-transparent",
      glowColor: "shadow-emerald-500/10 border-emerald-500/30",
    },
    {
      id: "modules",
      title: "Gerenciar Módulos",
      description:
        "Crie, reordene e estruture módulos educacionais, videoaulas e simulados interativos.",
      href: "/admin/modules",
      icon: Layers,
      badge: "Trilhas & Aulas",
      color: "text-indigo-500",
      gradient: "from-indigo-500/20 via-indigo-500/10 to-transparent",
      glowColor: "shadow-indigo-500/10 border-indigo-500/30",
    },
    {
      id: "users",
      title: "Painel de Usuários",
      description:
        "Gerencie contas de alunos, promova cargos (Admins/Moderadores), acompanhe progresso e status.",
      href: "/admin/usuarios",
      icon: Users,
      badge: "Super Admin",
      color: "text-sky-500",
      gradient: "from-sky-500/20 via-sky-500/10 to-transparent",
      glowColor: "shadow-sky-500/10 border-sky-500/30",
      superAdminOnly: true,
    },
    {
      id: "notificacoes",
      title: "Transmissão & Notificações",
      description:
        "Dispare comunicados em massa, avisos de novos módulos ou alertas direcionados por cidade ou cargo.",
      href: "/admin/notificacoes",
      icon: Megaphone,
      badge: "Comunicação",
      color: "text-[#E53935]",
      gradient: "from-[#E53935]/20 via-[#E53935]/10 to-transparent",
      glowColor: "shadow-[#E53935]/10 border-[#E53935]/30",
      superAdminOnly: true,
    },
    {
      id: "invites",
      title: "Convites Admin",
      description:
        "Gere links e convites de acesso seguro para novos instrutores, editores e moderadores.",
      href: "/admin/invites",
      icon: UserPlus,
      badge: "Equipe",
      color: "text-amber-500",
      gradient: "from-amber-500/20 via-amber-500/10 to-transparent",
      glowColor: "shadow-amber-500/10 border-amber-500/30",
    },
    {
      id: "auditoria",
      title: "Log de Auditoria",
      description:
        "Acompanhe o registro em tempo real de todas as ações administrativas, alterações e disparos efetuados.",
      href: "/admin/auditoria",
      icon: ShieldCheck,
      badge: "Segurança",
      color: "text-purple-500",
      gradient: "from-purple-500/20 via-purple-500/10 to-transparent",
      glowColor: "shadow-purple-500/10 border-purple-500/30",
      superAdminOnly: true,
    },
  ];

  const filteredServices = services.filter((s) => {
    if (s.superAdminOnly && !isSuperAdmin) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.title.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.badge.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Banner / Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-card via-card/90 to-primary/10 p-6 sm:p-8 border border-border/80 shadow-sm">
        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-bold">
            <Sparkles className="size-3.5" /> Hub Central de Serviços Administrativos
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-foreground">
              Central de Gestão & Operações
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
              Escolha abaixo a ferramenta que deseja utilizar para gerenciar conteúdos educacionais,
              usuários, transmissões ou auditorias da plataforma S.O.S Saber.
            </p>
          </div>

          {/* Quick Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 rounded-2xl bg-muted/40 border border-border/60 backdrop-blur-sm space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Total de Alunos
              </span>
              <p className="text-base sm:text-lg font-black text-foreground">
                {loadingMetrics ? "..." : metrics?.totalUsers || 0}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-muted/40 border border-border/60 backdrop-blur-sm space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Alunos Ativos
              </span>
              <p className="text-base sm:text-lg font-black text-emerald-500">
                {loadingMetrics ? "..." : metrics?.activeUsers || 0}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-muted/40 border border-border/60 backdrop-blur-sm space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Certificados
              </span>
              <p className="text-base sm:text-lg font-black text-amber-500">
                {loadingMetrics ? "..." : metrics?.totalCertificates || 0}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-muted/40 border border-border/60 backdrop-blur-sm space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Média Quizzes
              </span>
              <p className="text-base sm:text-lg font-black text-sky-500">
                {loadingMetrics ? "..." : `${metrics?.avgScore || 0}%`}
              </p>
            </div>
          </div>
        </div>

        {/* Decorative Background Element */}
        <div className="pointer-events-none absolute -right-10 -bottom-10 size-64 rounded-full bg-primary/5 blur-3xl" />
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Sliders className="size-4 text-primary" />
          <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">
            Ferramentas Disponíveis
          </h3>
          <span className="text-xs text-muted-foreground font-semibold px-2 py-0.5 rounded-full bg-muted/60">
            {filteredServices.length} serviços
          </span>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            placeholder="Buscar serviço..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs rounded-xl bg-card border-border/80"
          />
        </div>
      </div>

      {/* Services Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredServices.map((service) => {
          const Icon = service.icon;
          return (
            <motion.div
              key={service.id}
              whileHover={{ y: -4, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 350, damping: 22 }}
            >
              <Link
                to={service.href as any}
                className={`group relative flex flex-col justify-between h-full p-6 rounded-3xl bg-card border border-border/80 shadow-sm transition-all hover:shadow-xl hover:border-primary/40 overflow-hidden`}
              >
                {/* Subtle Card Background Accent */}
                <div
                  className={`pointer-events-none absolute top-0 inset-x-0 h-24 bg-gradient-to-b ${service.gradient} opacity-60 group-hover:opacity-100 transition-opacity`}
                />

                <div className="relative z-10 space-y-4">
                  {/* Card Header: Icon & Badge */}
                  <div className="flex items-center justify-between">
                    <div
                      className={`size-12 rounded-2xl bg-background border ${service.glowColor} flex items-center justify-center shadow-md group-hover:scale-110 transition-transform`}
                    >
                      <Icon className={`size-6 ${service.color}`} />
                    </div>

                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-muted/60 text-muted-foreground border border-border/60">
                      {service.badge}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-1.5">
                    <h4 className="text-base font-black text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                      {service.title}
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {service.description}
                    </p>
                  </div>
                </div>

                {/* Card Footer Action */}
                <div className="relative z-10 pt-6 mt-4 border-t border-border/50 flex items-center justify-between text-xs font-bold text-primary">
                  <span>Acessar Ferramenta</span>
                  <div className="size-7 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all group-hover:translate-x-1">
                    <ArrowRight className="size-3.5" />
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

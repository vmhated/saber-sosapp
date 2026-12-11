import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import {
  useProfile,
  useCertificates,
  useLearningPath,
  useAchievements,
  useAttempts,
} from "@/hooks/use-platform";
import { getXpProgressForLevel } from "@/components/profile/ProfileHero";
import {
  ALL_ACHIEVEMENTS,
  getUnlockedAchievementKeys,
} from "@/components/profile/ProfileAchievements";
import { ContinuarAprendendoCard } from "@/components/dashboard/ContinuarAprendendoCard";
import { GamificationCard } from "@/components/dashboard/GamificationCard";
import { SmartNextStep } from "@/components/dashboard/SmartNextStep";
import { StatsGrid } from "@/components/dashboard/StatsGrid";
import { CertificateCard } from "@/components/dashboard/CertificateCard";
import {
  Trophy,
  Clock,
  Flame,
  BookOpen,
  ChevronRight,
  Medal,
  Calendar,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemo } from "react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [{ title: "Dashboard — S.O.S Saber" }],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { user } = useAuth();
  const { data: profile, isLoading: isLoadingProfile } = useProfile();
  const { states, isLoading: isLoadingPath } = useLearningPath();
  const { data: userAchievements } = useAchievements();
  const { data: certificates } = useCertificates();
  const { data: attempts } = useAttempts();

  // Same rules as the profile page, so both screens always agree.
  const unlockedAchievements = useMemo(() => {
    const keys = getUnlockedAchievementKeys({
      userAchievements: userAchievements ?? [],
      completedModulesCount: states.filter((s) => s.passed).length,
      totalModulesCount: states.length,
      certificatesCount: certificates?.length ?? 0,
      highScore: (attempts ?? []).reduce((max, a) => Math.max(max, Number(a.score) || 0), 0),
    });
    return ALL_ACHIEVEMENTS.filter((a) => keys.has(a.key));
  }, [userAchievements, states, certificates, attempts]);

  // Calculate current/active learning state
  const activeState = useMemo(() => {
    if (!states) return null;
    // Find first unfinished module, or use first module if all finished
    return states.find((s) => s.unlocked && !s.passed) || states[0];
  }, [states]);

  // Aggregate stats
  const stats = useMemo(() => {
    if (!states || !profile) return [];

    const totalLessonsCompleted = states.reduce((sum, s) => sum + s.completedCount, 0);
    const totalSecondsSpent = states.reduce((sum, s) => sum + s.secondsSpent, 0);
    const hoursSpent = (totalSecondsSpent / 3600).toFixed(1).replace(".", ",");
    const modulesCompleted = states.filter((s) => s.passed).length;

    return [
      { label: "Aulas Concluídas", value: totalLessonsCompleted, icon: BookOpen },
      {
        label: "Horas de Estudo",
        value: `${hoursSpent}h`,
        icon: Clock,
        color: "bg-blue-500/10 text-blue-500",
      },
      {
        label: "Módulos Finalizados",
        value: modulesCompleted,
        icon: Trophy,
        color: "bg-amber-500/10 text-amber-500",
      },
      {
        label: "Ofensiva Atual",
        value: `${profile.current_streak || 0} ${profile.current_streak === 1 ? "Dia" : "Dias"}`,
        icon: Flame,
        color: "bg-orange-500/10 text-orange-500",
      },
    ];
  }, [states, profile]);

  if (isLoadingProfile || isLoadingPath) {
    return (
      <div className="space-y-6 sm:space-y-8 animate-pulse">
        <div className="grid gap-4 sm:gap-6 md:grid-cols-[1fr_350px]">
          <Skeleton className="h-40 sm:h-48 rounded-2xl sm:rounded-3xl" />
          <Skeleton className="h-40 sm:h-48 rounded-2xl sm:rounded-3xl" />
        </div>
        <Skeleton className="h-56 sm:h-64 rounded-2xl sm:rounded-[2rem]" />
        <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 sm:h-32 rounded-2xl sm:rounded-3xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-10 pb-20">
      <h1 className="sr-only">Dashboard</h1>
      {/* Top Section: Gamification & Stats */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4 sm:space-y-6">
          <GamificationCard
            name={profile?.full_name || user?.email?.split("@")[0] || "Aluno"}
            avatarUrl={profile?.avatar_url}
            level={profile?.level || 1}
            xp={profile?.xp || 0}
            nextLevelXp={getXpProgressForLevel(profile?.xp || 0, profile?.level || 1).nextLevelXp}
          />
          <SmartNextStep recommendation={activeState?.smartRecommendation || null} />
        </div>

        <div className="soft-card p-4 sm:p-6 border border-border/50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Medal className="size-4 text-primary" /> Conquistas Recentes
            </h3>
            <Link to="/perfil" className="text-xs font-bold text-primary hover:underline">
              Ver todas
            </Link>
          </div>
          <div className="space-y-3 sm:space-y-4">
            {unlockedAchievements.length > 0 ? (
              unlockedAchievements.slice(0, 3).map((achievement) => (
                <div key={achievement.key} className="flex items-center gap-3">
                  <div className="size-9 sm:size-10 rounded-full bg-accent flex items-center justify-center shrink-0">
                    {achievement.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{achievement.title}</p>
                    <p className="text-[11px] sm:text-xs text-muted-foreground line-clamp-1">
                      {achievement.description}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-4 text-center">
                <p className="text-xs text-muted-foreground italic">
                  Continue estudando para desbloquear conquistas!
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Feature: Continuing Learning */}
      {activeState && (
        <ContinuarAprendendoCard
          moduleTitle={activeState.module.title}
          lessonTitle={activeState.nextLesson?.title || activeState.module.title}
          percent={activeState.percent}
          completedCount={activeState.completedCount}
          totalLessons={activeState.lessons.length}
          totalSeconds={activeState.secondsSpent}
          moduleSlug={activeState.module.slug}
          lessonSlug={activeState.nextLesson?.slug}
          isQuiz={!activeState.nextLesson && !activeState.passed}
          isComplete={!activeState.nextLesson && activeState.passed}
        />
      )}

      {/* Bento Grid Stats */}
      <StatsGrid stats={stats} />

      {/* Journey & Content */}
      <div className="grid gap-6 sm:gap-8 lg:grid-cols-[2fr_1fr]">
        <section className="space-y-4 sm:space-y-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">Sua Jornada</h2>
            <Link
              to="/modulos"
              className="text-xs sm:text-sm font-bold text-primary flex items-center gap-1 shrink-0"
            >
              Ver currículo <ChevronRight className="size-3.5 sm:size-4" />
            </Link>
          </div>

          <div className="grid gap-4">
            {states?.map((state) => (
              <Link
                key={state.module.id}
                to="/modulos/$slug"
                params={{ slug: state.module.slug }}
                className={`group relative overflow-hidden rounded-2xl border p-5 transition-all hover:scale-[1.01] ${
                  state.unlocked
                    ? "bg-card border-border hover:border-primary/40"
                    : "bg-muted/30 border-transparent opacity-60 cursor-not-allowed"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`size-12 rounded-xl flex items-center justify-center font-black ${
                      state.passed
                        ? "bg-green-500/10 text-green-600"
                        : state.unlocked
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {state.passed ? "✓" : state.module.order_index}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold truncate">{state.module.title}</h4>
                    <p className="text-xs text-muted-foreground">
                      {state.lessons.length} aulas • {state.percent}% concluído
                    </p>
                  </div>
                  {!state.unlocked && <Clock className="size-5 text-muted-foreground" />}
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black tracking-tight">Certificados</h2>
            {certificates && certificates.length > 0 && (
              <Link
                to="/certificados"
                className="text-sm font-bold text-primary flex items-center gap-1"
              >
                Ver todos <ChevronRight className="size-4" />
              </Link>
            )}
          </div>

          <div className="space-y-4">
            {certificates && certificates.length > 0 ? (
              certificates
                .slice(0, 3)
                .map((cert) => (
                  <CertificateCard
                    key={cert.id}
                    title={cert.module_title || "Módulo"}
                    date={cert.issued_at}
                    score={cert.score}
                    moduleId={cert.module_id || ""}
                    slug={cert.id}
                  />
                ))
            ) : (
              <div className="soft-card p-8 border-dashed border-2 flex flex-col items-center justify-center text-center gap-4">
                <div className="size-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                  <Trophy className="size-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold">Nenhum certificado ainda</p>
                  <p className="text-xs text-muted-foreground">
                    Conclua um módulo com 85% de acerto para ganhar seu primeiro certificado.
                  </p>
                </div>
                <Button variant="outline" size="sm" className="rounded-full" asChild>
                  <Link to="/modulos">Começar a estudar</Link>
                </Button>
              </div>
            )}
          </div>

          {/* Daily Tip / Quick Tip */}
          <div className="mt-8 relative overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground">
            <div className="relative z-10 space-y-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-5" />
                <span className="text-[10px] font-black uppercase tracking-widest opacity-80">
                  Dica de Ouro
                </span>
              </div>
              <p className="text-sm font-bold leading-relaxed">
                "Mantenha sempre a calma ao prestar os primeiros socorros. Sua tranquilidade ajuda a
                vítima a se sentir segura."
              </p>
              <span className="text-[10px] opacity-60 flex items-center gap-1">
                <Calendar className="size-3" /> Hoje
              </span>
            </div>
            <div className="absolute -right-4 -bottom-4 size-24 rounded-full bg-white/10 blur-2xl" />
          </div>
        </section>
      </div>
    </div>
  );
}

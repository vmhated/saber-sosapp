import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { useProfile, useCertificates, useLearningPath } from "@/hooks/use-platform";
import { useGamification } from "@/hooks/use-gamification";
import { ACHIEVEMENT_ICONS } from "@/components/profile/ProfileAchievements";
import { ContinuarAprendendoCard } from "@/components/dashboard/ContinuarAprendendoCard";
import { GamificationCard } from "@/components/dashboard/GamificationCard";
import { StatsGrid } from "@/components/dashboard/StatsGrid";
import { CertificateCard } from "@/components/dashboard/CertificateCard";
import { BookOpen, ChevronRight, Clock, Flame, Lightbulb, Trophy } from "lucide-react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { ProfileTrail } from "@/components/profile/ProfileTrail";
import { useMemo } from "react";

const SECTION_LINK =
  "inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-md text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary/40";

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
  const { data: certificates } = useCertificates();
  // Same XP and achievement rules as the profile page, so both screens always agree.
  const gamification = useGamification();
  const unlockedAchievements = gamification.achievements.filter((a) => a.unlocked);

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
      { label: "Aulas concluídas", value: totalLessonsCompleted, icon: BookOpen },
      {
        label: "Horas de estudo",
        value: `${hoursSpent}h`,
        icon: Clock,
      },
      {
        label: "Módulos finalizados",
        value: modulesCompleted,
        icon: Trophy,
      },
      {
        label: "Dias seguidos",
        value: profile.current_streak || 0,
        icon: Flame,
      },
    ];
  }, [states, profile]);

  if (isLoadingProfile || isLoadingPath) {
    return <PageSkeleton label="Carregando seu painel" />;
  }

  return (
    <div className="stack-page">
      <h1 className="sr-only">Dashboard</h1>

      <GamificationCard
        name={profile?.full_name || user?.email?.split("@")[0] || "Aluno"}
        avatarUrl={profile?.avatar_url}
        level={gamification.level.level}
        xp={gamification.xp.total}
        xpToNext={gamification.level.xpToNext}
        progressPercent={gamification.level.progressPercent}
        isMaxLevel={gamification.level.nextThreshold === null}
      />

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

      <StatsGrid stats={stats} />

      <div className="grid gap-10 pt-2 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
        <section className="min-w-0 space-y-5" aria-labelledby="jornada-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="jornada-title" className="text-xl font-extrabold">
              Sua jornada
            </h2>
            <Link to="/modulos" className={SECTION_LINK}>
              Ver módulos <ChevronRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ProfileTrail states={states} />
        </section>

        <aside className="min-w-0 space-y-10">
          <section className="space-y-4" aria-labelledby="conquistas-title">
            <div className="flex items-center justify-between gap-3">
              <h2 id="conquistas-title" className="text-xl font-extrabold">
                Conquistas
              </h2>
              <Link to="/perfil" className={SECTION_LINK}>
                Ver todas <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>
            {unlockedAchievements.length > 0 ? (
              <ul className="space-y-4">
                {unlockedAchievements.slice(0, 3).map((achievement) => (
                  <li key={achievement.key} className="flex items-center gap-3">
                    <span
                      className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
                      aria-hidden
                    >
                      {ACHIEVEMENT_ICONS[achievement.key]("size-[18px]")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{achievement.title}</p>
                      <p className="text-sm leading-snug text-muted-foreground">
                        {achievement.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                A primeira conquista vem ao concluir um módulo.
              </p>
            )}
          </section>

          <section className="space-y-4" aria-labelledby="certificados-title">
            <div className="flex items-center justify-between gap-3">
              <h2 id="certificados-title" className="text-xl font-extrabold">
                Certificados
              </h2>
              {certificates && certificates.length > 0 && (
                <Link to="/certificados" className={SECTION_LINK}>
                  Ver todos <ChevronRight className="size-4" aria-hidden />
                </Link>
              )}
            </div>
            {certificates && certificates.length > 0 ? (
              <div className="space-y-3">
                {certificates.slice(0, 3).map((cert) => (
                  <CertificateCard
                    key={cert.id}
                    title={cert.module_title || "Módulo"}
                    date={cert.issued_at}
                    score={cert.score}
                    moduleId={cert.module_id || ""}
                    slug={cert.id}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Conclua um módulo com 85% de acerto para ganhar seu primeiro certificado.
              </p>
            )}
          </section>

          <section className="rounded-2xl bg-primary/10 p-5" aria-labelledby="dica-title">
            <h2 id="dica-title" className="flex items-center gap-2 text-sm font-bold text-primary">
              <Lightbulb className="size-4" aria-hidden /> Dica de ouro
            </h2>
            <p className="mt-2 text-pretty text-sm leading-relaxed">
              Mantenha sempre a calma ao prestar os primeiros socorros. Sua tranquilidade ajuda a
              vítima a se sentir segura.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

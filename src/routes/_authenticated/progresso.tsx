import { createFileRoute } from "@tanstack/react-router";
import { Activity, Award, BarChart3, BookOpen, Clock, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { StatsGrid } from "@/components/dashboard/StatsGrid";
import { Progress } from "@/components/ui/progress";
import { useLearningPath, useAttempts, useCertificates, useModules } from "@/hooks/use-platform";
import { formatDuration } from "@/lib/platform";

export const Route = createFileRoute("/_authenticated/progresso")({
  head: () => ({
    meta: [
      { title: "Meu Progresso — S.O.S Saber" },
      {
        name: "description",
        content: "Acompanhe aulas concluídas, tempo de estudo e desempenho nos simulados.",
      },
      { property: "og:title", content: "Meu Progresso — S.O.S Saber" },
      {
        property: "og:description",
        content: "Acompanhe seu desempenho na formação em primeiros socorros.",
      },
    ],
  }),
  component: ProgressoPage,
});

function ProgressoPage() {
  const { states, totalSeconds, overallPercent, isLoading: pathLoading } = useLearningPath();
  const { data: attempts, isLoading: attemptsLoading } = useAttempts();
  const { data: certificates, isLoading: certsLoading } = useCertificates();
  const { data: modules } = useModules();

  if (pathLoading || attemptsLoading || certsLoading) {
    return <PageSkeleton label="Carregando seu progresso" />;
  }

  // Calculated Stats
  const completedModules = states.filter((s) => s.passed).length;
  const totalModules = states.length;

  const averageScore =
    attempts && attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + Number(a.score), 0) / attempts.length)
      : 0;

  const passedAttempts = attempts?.filter((a) => a.passed).length ?? 0;

  return (
    <div className="stack-page">
      <PageHeader
        title="Seu progresso"
        description="Acompanhe suas estatísticas de estudo, tempo dedicado e histórico de avaliações."
      />

      <StatsGrid
        stats={[
          { label: "da trilha concluída", value: `${overallPercent}%`, icon: TrendingUp },
          { label: "de estudo em aulas", value: formatDuration(totalSeconds), icon: Clock },
          {
            label: `de ${totalModules} módulos concluídos`,
            value: completedModules,
            icon: BookOpen,
          },
          {
            label: certificates?.length === 1 ? "certificado" : "certificados",
            value: certificates?.length ?? 0,
            icon: Award,
          },
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-10 pt-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        {/* Module breakdown */}
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-extrabold">
            <Activity className="size-5 text-primary" /> Por módulo
          </h2>
          <div className="divide-y divide-border rounded-2xl border border-border bg-card">
            {states.map((s, i) => (
              <div
                key={s.module.id}
                className="flex items-center gap-3.5 p-4 sm:gap-4"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 font-bold tabular-nums text-primary">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <p className="font-semibold leading-snug">{s.module.title}</p>
                    {s.passed && (
                      <span className="text-xs font-semibold text-success">
                        Concluído
                      </span>
                    )}
                  </div>
                  <Progress
                    value={s.percent}
                    className="mt-2 h-1.5 w-full"
                    aria-label={`Progresso em ${s.module.title}`}
                  />
                  <p className="mt-1.5 text-sm text-muted-foreground tabular-nums">
                    {s.completedCount} de {s.lessons.length} aulas finalizadas
                  </p>
                </div>
                <span className="text-sm font-bold tabular-nums">{s.percent}%</span>
              </div>
            ))}
          </div>
        </section>

        {/* History of attempts */}
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-extrabold">
            <BarChart3 className="size-5 text-primary" /> Simulados
          </h2>

          <div className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Média das notas</span>
              <span className="font-extrabold text-foreground">{averageScore}%</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Tentativas</span>
              <span className="font-extrabold text-foreground">{attempts?.length ?? 0}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Aprovações</span>
              <span className="font-extrabold text-success">{passedAttempts}</span>
            </div>
          </div>

          <div className="space-y-2 sm:max-h-[320px] sm:overflow-y-auto">
            {attempts && attempts.length > 0 ? (
              attempts.map((attempt) => {
                const moduleTitle =
                  modules?.find((m) => m.id === attempt.module_id)?.title ?? "Simulado Final";
                const dateStr = new Date(attempt.created_at).toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "short",
                });

                return (
                  <div
                    key={attempt.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{moduleTitle}</p>
                      <p className="text-muted-foreground mt-0.5">
                        {dateStr}, {attempt.correct_count} de {attempt.total_count} acertos
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold tabular-nums ${attempt.passed ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}
                    >
                      {attempt.score}%
                    </span>
                  </div>
                );
              })
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Suas notas aparecem aqui depois do primeiro simulado.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  BookOpen,
  Clock,
  BarChart3,
  TrendingUp,
  CheckCircle,
  HelpCircle,
  Activity,
} from "lucide-react";
import { PageHeader } from "@/components/AppShell";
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
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-muted-foreground">Carregando estatísticas de progresso...</p>
      </div>
    );
  }

  // Calculated Stats
  const totalLessons = states.reduce((sum, s) => sum + s.lessons.length, 0);
  const completedLessons = states.reduce((sum, s) => sum + s.completedCount, 0);
  const completedModules = states.filter((s) => s.passed).length;
  const totalModules = states.length;

  const averageScore =
    attempts && attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + Number(a.score), 0) / attempts.length)
      : 0;

  const passedAttempts = attempts?.filter((a) => a.passed).length ?? 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Seu Progresso"
        description="Acompanhe suas estatísticas de estudo, tempo dedicado e histórico de avaliações."
      />

      {/* Main Stats Banner */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Overall Completion */}
        <div className="soft-card border border-border p-5 bg-card flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Aproveitamento
              </span>
              <p className="text-2xl font-extrabold">{overallPercent}%</p>
            </div>
            <TrendingUp className="size-6 text-primary" />
          </div>
          <div className="mt-4">
            <Progress value={overallPercent} className="h-1.5" />
          </div>
        </div>

        {/* Study Time */}
        <div className="soft-card border border-border p-5 bg-card flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Tempo Estudado
              </span>
              <p className="text-2xl font-extrabold">{formatDuration(totalSeconds)}</p>
            </div>
            <Clock className="size-6 text-primary" />
          </div>
          <p className="text-xs text-muted-foreground mt-4">Tempo total em aulas</p>
        </div>

        {/* Modules completed */}
        <div className="soft-card border border-border p-5 bg-card flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Módulos Concluídos
              </span>
              <p className="text-2xl font-extrabold">
                {completedModules} / {totalModules}
              </p>
            </div>
            <BookOpen className="size-6 text-primary" />
          </div>
          <p className="text-xs text-muted-foreground mt-4">
            {totalModules - completedModules} módulo(s) restante(s)
          </p>
        </div>

        {/* Certificates */}
        <div className="soft-card border border-border p-5 bg-card flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Certificados
              </span>
              <p className="text-2xl font-extrabold">{certificates?.length ?? 0}</p>
            </div>
            <Award className="size-6 text-primary" />
          </div>
          <p className="text-xs text-muted-foreground mt-4">Emitidos para esta conta</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] items-start">
        {/* Module breakdown */}
        <section className="space-y-4">
          <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2">
            <Activity className="size-5 text-primary" /> Detalhamento por Módulo
          </h2>
          <div className="space-y-3">
            {states.map((s, i) => (
              <div
                key={s.module.id}
                className="soft-card border border-border p-4 bg-card/60 flex items-center justify-between gap-4"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-accent text-sm font-extrabold text-accent-foreground shrink-0">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold truncate text-sm">{s.module.title}</p>
                    {s.passed && (
                      <span className="text-[10px] font-bold text-success uppercase">
                        ✓ Concluído
                      </span>
                    )}
                  </div>
                  <Progress value={s.percent} className="mt-2 h-1 w-full" />
                  <p className="text-xs text-muted-foreground mt-1.5">
                    {s.completedCount} de {s.lessons.length} aulas finalizadas
                  </p>
                </div>
                <span className="text-sm font-extrabold text-muted-foreground">{s.percent}%</span>
              </div>
            ))}
          </div>
        </section>

        {/* History of attempts */}
        <section className="space-y-4">
          <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2">
            <BarChart3 className="size-5 text-primary" /> Histórico de Simulados
          </h2>

          <div className="soft-card border border-border p-5 bg-card/45 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Média das Notas</span>
              <span className="font-extrabold text-foreground">{averageScore}%</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total de Tentativas</span>
              <span className="font-extrabold text-foreground">{attempts?.length ?? 0}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Aprovações</span>
              <span className="font-extrabold text-success">{passedAttempts}</span>
            </div>
          </div>

          <div className="space-y-2 mt-4 max-h-[300px] overflow-y-auto pr-1">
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
                    className="p-3 rounded-2xl border border-border bg-card/30 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold truncate text-foreground">{moduleTitle}</p>
                      <p className="text-muted-foreground mt-0.5">
                        {dateStr} · {attempt.correct_count} de {attempt.total_count} acertos
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${attempt.passed ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}
                    >
                      {attempt.score}%
                    </span>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-muted-foreground text-center py-6">
                Nenhum simulado realizado ainda.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Lock,
  Play,
  ArrowLeft,
  ChevronRight,
  Target,
  Shield,
  ListChecks,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useLearningPath, useProgress, useRole } from "@/hooks/use-platform";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { formatDuration } from "@/lib/platform";
import { EditContentButton } from "@/components/admin/EditContentButton";

function formatSlugLabel(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

const LEVEL_LABELS: Record<string, string> = {
  basico: "Básico",
  intermediario: "Intermediário",
  avancado: "Avançado",
};

export const Route = createFileRoute("/modulos/$slug/")({
  staticData: { sitemap: true },
  head: ({ params }) => {
    const name = formatSlugLabel(params.slug);
    const url = `https://saber-sosapp.lovable.app/modulos/${params.slug}`;
    return {
      meta: [
        { title: `${name} — Módulo de Primeiros Socorros | S.O.S Saber` },
        {
          name: "description",
          content: `Estude o módulo ${name}: aulas estruturadas, materiais práticos e simulado final de primeiros socorros no S.O.S Saber.`,
        },
        { property: "og:title", content: `${name} — Módulo S.O.S Saber` },
        {
          property: "og:description",
          content: `Aulas, revisão e simulado final do módulo ${name} de primeiros socorros.`,
        },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: ModulePage,
});

function ModulePage() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { isStaff, ready: roleReady } = useRole();
  const isAdminPreview =
    typeof window !== "undefined" &&
    window.location.search.includes("admin_preview=true") &&
    isStaff;
  const { states, isLoading } = useLearningPath(isAdminPreview);
  const { data: progress } = useProgress();
  const state = states.find((s) => s.module.slug === slug);

  // Redirect if module is locked and user is not staff
  useEffect(() => {
    if (isLoading || !roleReady || !state) return;
    if (!state.unlocked && !isStaff) {
      toast.error("Este módulo está bloqueado. Conclua o módulo anterior primeiro.");
      navigate({ to: "/modulos", replace: true });
    }
  }, [isLoading, roleReady, state, isStaff, navigate]);

  // Queries to fetch step progress to determine if the module review has been completed
  const { data: stepProgress } = useQuery({
    queryKey: ["step-progress", user?.id, state?.module.id],
    queryFn: async () => {
      if (!user?.id || !state?.module.id) return [];
      const { data } = await supabase
        .from("lesson_step_progress")
        .select("*")
        .eq("user_id", user.id)
        .eq("module_id", state.module.id);
      return data ?? [];
    },
    enabled: !!user && !!state?.module.id,
  });

  if (!isLoading && !state) {
    return (
      <AppShell>
        <div className="flex h-64 flex-col items-center justify-center gap-4">
          <p className="text-muted-foreground">Módulo não encontrado.</p>
          <Button asChild>
            <Link to="/modulos">Voltar para módulos</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  // While loading, or while a locked module redirects back to /modulos.
  if (isLoading || !state || !roleReady || (!state.unlocked && !isStaff)) {
    return (
      <AppShell>
        <PageSkeleton label="Carregando módulo" />
      </AppShell>
    );
  }

  const {
    module,
    lessons,
    completedCount,
    percent,
    unlocked,
    passed,
    bestScore,
    secondsSpent,
    nextLesson,
  } = state;

  const allLessonsCompleted = completedCount === lessons.length && lessons.length > 0;
  const completedLessonIds = new Set(
    (progress ?? []).filter((p) => p.completed_at).map((p) => p.lesson_id),
  );
  // The review is recorded on the module's last lesson; accept it on any lesson of this module.
  const isReviewCompleted =
    stepProgress?.some((sp) => sp.step === "module_review" && sp.completed_at) ?? false;

  // Requirements description
  const reqText =
    "Conclua todas as aulas e atinja pelo menos 85% de aproveitamento no simulado final.";

  return (
    <AppShell>
      <div className="stack-page">
        <div className="-mb-4 -mt-2">
          <Link
            to="/modulos"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <ArrowLeft className="size-4" aria-hidden /> Todos os módulos
          </Link>
        </div>

        {/* Cabeçalho do Módulo */}
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                Nível {(LEVEL_LABELS[module.level ?? ""] ?? module.level ?? "Básico").toLowerCase()}
              </span>
              {passed && (
                <span className="flex items-center gap-1 rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">
                  <CheckCircle2 className="size-3.5" aria-hidden /> Aprovado
                </span>
              )}
            </div>
            <h1 className="text-balance text-[length:var(--text-fluid-2xl)] font-extrabold leading-tight">{module.title}</h1>
            <p className="text-pretty text-base leading-relaxed text-muted-foreground">
              {module.description || module.summary || "Sem descrição disponível."}
            </p>

            {/* Objetivos de Aprendizagem */}
            {module.objectives && module.objectives.length > 0 && (
              <div className="pt-2">
                <h2 className="flex items-center gap-2 text-base font-bold">
                  <Target className="size-4 text-primary" aria-hidden /> O que você vai aprender
                </h2>
                <ul className="mt-3 grid gap-x-6 gap-y-2 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                  {module.objectives.map((obj, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Card de Progresso e Métricas */}
          <div className="soft-card card-pad self-start">
            <div>
              <div className="flex items-end justify-between">
                <span className="text-sm font-semibold text-muted-foreground">Seu progresso</span>
                <span className="text-3xl font-extrabold leading-none tabular-nums">{percent}%</span>
              </div>
              <Progress value={percent} className="mt-3 h-2" aria-label="Seu progresso no módulo" />
              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Aulas concluídas</dt>
                  <dd className="text-lg font-bold mt-0.5">
                    {completedCount}/{lessons.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Tempo estudado</dt>
                  <dd className="text-lg font-bold mt-0.5">{formatDuration(secondsSpent)}</dd>
                </div>
              </dl>
              {passed && (
                <div className="mt-4 border-t border-border pt-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Melhor nota no simulado</span>
                    <span className="font-bold text-success">{bestScore}%</span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 border-t border-border pt-4">
              <div className="flex items-start gap-2.5 text-sm text-muted-foreground leading-relaxed">
                <Shield className="size-4 shrink-0 text-primary mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground">Para concluir</p>
                  <p>{reqText}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Grade de Conteúdo */}
        <div className="grid items-start gap-8 pt-2 lg:grid-cols-[1.6fr_0.9fr]">
          {/* Lista de Aulas */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-xl font-extrabold">
              <BookOpen className="size-5 text-primary" aria-hidden /> Aulas
            </h2>
            <ol className="space-y-2.5">
              {lessons.map((lesson, i) => {
                // Same source the certificate uses: lesson_progress.completed_at.
                const lessonComplete = completedLessonIds.has(lesson.id);

                const isActive = lesson.id === nextLesson?.id;
                const isLocked = !lessonComplete && !isActive && i > completedCount;

                let statusIcon = <Circle className="size-5 text-muted-foreground" />;
                let cardStyle = "border-border bg-card hover:border-primary/40";

                if (lessonComplete) {
                  statusIcon = <CheckCircle2 className="size-5 text-success fill-success/10" />;
                  cardStyle = "border-success/25 bg-success/5 hover:border-success/50";
                } else if (isActive) {
                  statusIcon = <Play className="size-5 fill-current text-primary" />;
                  cardStyle = "border-primary/45 bg-primary/5 hover:border-primary";
                } else if (isLocked) {
                  statusIcon = <Lock className="size-5 text-muted-foreground/60" />;
                  cardStyle = "border-dashed border-border";
                }

                return (
                  <li key={lesson.id}>
                    {isLocked ? (
                      <div className={`flex min-h-16 items-center gap-3.5 rounded-2xl border p-4 ${cardStyle}`}>
                        <span className="shrink-0">{statusIcon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-muted-foreground">
                            Aula {i + 1}, bloqueada
                          </p>
                          <h3 className="mt-0.5 font-semibold leading-snug text-muted-foreground">
                            {lesson.title}
                          </h3>
                        </div>
                      </div>
                    ) : (
                      <Link
                        to="/modulos/$slug/aula/$lessonSlug"
                        params={{ slug, lessonSlug: lesson.slug }}
                        className={`flex min-h-16 items-center gap-3.5 rounded-2xl border p-4 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 ${cardStyle}`}
                      >
                        <span className="shrink-0">{statusIcon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-muted-foreground">
                            Aula {i + 1}
                            {lessonComplete ? ", concluída" : isActive ? ", próxima" : ""}
                          </p>
                          <h3 className="mt-0.5 font-bold leading-snug">{lesson.title}</h3>
                        </div>
                        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Etapas Finais do Módulo */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-xl font-extrabold">
              <ListChecks className="size-5 text-primary" aria-hidden /> Conclusão do módulo
            </h2>

            <div className="space-y-2.5">
              {/* Etapa 1: Revisão do Módulo */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 ${
                  allLessonsCompleted
                    ? isReviewCompleted
                      ? "border-success/20 bg-success/5"
                      : "border-primary/30 bg-primary/5"
                    : "border-dashed border-border"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5">
                    {isReviewCompleted ? (
                      <CheckCircle2 className="size-5 text-success" />
                    ) : allLessonsCompleted ? (
                      <Circle className="size-5 text-primary" />
                    ) : (
                      <Lock className="size-5 text-muted-foreground" />
                    )}
                  </span>
                  <div className="space-y-3 flex-1">
                    <div>
                      <h3 className="font-bold">Revisão do módulo</h3>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                        Consolide as lições estudadas antes do simulado avaliativo.
                      </p>
                    </div>

                    {allLessonsCompleted && !isReviewCompleted && (
                      <Button asChild className="w-full">
                        <Link
                          to="/modulos/$slug/aula/$lessonSlug"
                          params={{ slug, lessonSlug: "revisao" }}
                        >
                          Estudar revisão do módulo
                        </Link>
                      </Button>
                    )}

                    {isReviewCompleted && (
                      <div className="flex items-center gap-1 text-sm font-medium text-success">
                        Revisão concluída
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Etapa 2: Simulado Final */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 ${
                  isReviewCompleted
                    ? passed
                      ? "border-success/20 bg-success/5"
                      : "border-primary/30 bg-primary/5"
                    : "border-dashed border-border"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5">
                    {passed ? (
                      <CheckCircle2 className="size-5 text-success" />
                    ) : isReviewCompleted ? (
                      <Circle className="size-5 text-primary" />
                    ) : (
                      <Lock className="size-5 text-muted-foreground" />
                    )}
                  </span>
                  <div className="space-y-3 flex-1">
                    <div>
                      <h3 className="font-bold">Simulado final</h3>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                        Teste seus conhecimentos. Exige 85% de acertos para liberação do
                        certificado.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <Button
                        asChild
                        variant={isReviewCompleted ? (passed ? "outline" : "default") : "secondary"}
                        className="w-full sm:flex-1"
                      >
                        <Link to="/modulos/$slug/simulado" params={{ slug }}>
                          {passed
                            ? "Refazer simulado"
                            : user
                              ? "Iniciar simulado final"
                              : "Testar simulado livre"}
                        </Link>
                      </Button>
                    </div>

                    {passed && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-1 text-sm font-medium text-success">
                          Simulado aprovado com {bestScore}%
                        </div>
                        <Button
                          asChild
                          className="w-full"
                        >
                          <Link to="/certificados">
                            <Award /> Ver certificado
                          </Link>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
        <EditContentButton type="module" id={module.id} />
      </div>
    </AppShell>
  );
}

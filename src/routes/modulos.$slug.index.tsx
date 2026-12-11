import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  Award,
  BookOpen,
  Clock,
  CheckCircle2,
  Circle,
  Lock,
  Play,
  ArrowRight,
  Target,
  AlertTriangle,
  Shield,
  Check,
  ListChecks,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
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
        <div className="flex h-64 items-center justify-center">
          <p className="text-muted-foreground">Carregando informações do módulo...</p>
        </div>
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
      <div className="space-y-8">
        {/* Breadcrumb e Voltar */}
        <div>
          <Link
            to="/modulos"
            className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            ← Voltar para todos os módulos
          </Link>
        </div>

        {/* Cabeçalho do Módulo */}
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-bold text-primary uppercase tracking-wider">
                Módulo {LEVEL_LABELS[module.level ?? ""] ?? (module.level || "Básico")}
              </span>
              {passed && (
                <span className="rounded-full bg-success/15 border border-success/20 px-3 py-1 text-xs font-bold text-success flex items-center gap-1">
                  ✓ Aprovado
                </span>
              )}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{module.title}</h1>
            <p className="text-base text-muted-foreground leading-relaxed">
              {module.description || module.summary || "Sem descrição disponível."}
            </p>

            {/* Objetivos de Aprendizagem */}
            {module.objectives && module.objectives.length > 0 && (
              <div className="rounded-2xl border border-border bg-card p-5 mt-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <Target className="size-4 text-primary" /> Objetivos de Aprendizagem
                </h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2 text-sm text-foreground/80">
                  {module.objectives.map((obj, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="mt-1 text-primary text-xs font-bold">•</span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Card de Progresso e Métricas */}
          <div className="soft-card border border-border p-6 flex flex-col justify-between bg-card/50 backdrop-blur-md">
            <div>
              <div className="flex items-end justify-between">
                <span className="text-sm font-semibold text-muted-foreground">Seu progresso</span>
                <span className="text-3xl font-extrabold">{percent}%</span>
              </div>
              <Progress value={percent} className="mt-3 h-2" />
              <dl className="mt-6 grid grid-cols-2 gap-4 text-sm border-t border-border pt-5">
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
                <div className="mt-5 border-t border-border pt-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Melhor nota no simulado</span>
                    <span className="font-bold text-success">{bestScore}%</span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-border pt-5 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed">
                <Shield className="size-4 shrink-0 text-primary mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground">Requisitos para conclusão:</p>
                  <p>{reqText}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Grade de Conteúdo */}
        <div className="grid gap-8 lg:grid-cols-[1.6fr_0.9fr] items-start">
          {/* Lista de Aulas */}
          <section className="space-y-4">
            <h2 className="text-xl font-extrabold tracking-tight flex items-center gap-2">
              <BookOpen className="size-5 text-primary" /> Grade de Aulas
            </h2>
            <ol className="space-y-3">
              {lessons.map((lesson, i) => {
                // Same source the certificate uses: lesson_progress.completed_at.
                const lessonComplete = completedLessonIds.has(lesson.id);

                const isActive = lesson.id === nextLesson?.id;
                const isLocked = !lessonComplete && !isActive && i > completedCount;

                let statusIcon = <Circle className="size-5 text-muted-foreground" />;
                let cardStyle = "border-border hover:bg-card/70";

                if (lessonComplete) {
                  statusIcon = <CheckCircle2 className="size-5 text-success fill-success/10" />;
                  cardStyle = "border-success/20 bg-success/5 hover:bg-success/8";
                } else if (isActive) {
                  statusIcon = <Play className="size-5 text-primary animate-pulse" />;
                  cardStyle =
                    "border-primary/45 bg-primary/4 hover:border-primary shadow-[0_0_15px_rgba(var(--primary-rgb),0.1)]";
                } else if (isLocked) {
                  statusIcon = <Lock className="size-5 text-muted-foreground/60" />;
                  cardStyle = "border-border/50 opacity-60 pointer-events-none";
                }

                return (
                  <li key={lesson.id}>
                    {isLocked ? (
                      <div className={`soft-card flex items-center gap-4 border p-4 ${cardStyle}`}>
                        <span className="shrink-0">{statusIcon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-muted-foreground uppercase">
                            Aula {String(i + 1).padStart(2, "0")}
                          </p>
                          <h3 className="font-bold text-muted-foreground/80 truncate mt-0.5">
                            {lesson.title}
                          </h3>
                        </div>
                      </div>
                    ) : (
                      <Link
                        to="/modulos/$slug/aula/$lessonSlug"
                        params={{ slug, lessonSlug: lesson.slug }}
                        className={`soft-card flex items-center gap-4 border p-4 transition-all ${cardStyle}`}
                      >
                        <span className="shrink-0">{statusIcon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-muted-foreground uppercase">
                            Aula {String(i + 1).padStart(2, "0")} {isActive && "· Em andamento"}
                          </p>
                          <h3 className="font-bold truncate mt-0.5">{lesson.title}</h3>
                        </div>
                        <ArrowRight className="size-4 text-muted-foreground shrink-0" />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Etapas Finais do Módulo */}
          <section className="space-y-6">
            <h2 className="text-xl font-extrabold tracking-tight flex items-center gap-2">
              <ListChecks className="size-5 text-primary" /> Conclusão do Módulo
            </h2>

            <div className="space-y-4">
              {/* Etapa 1: Revisão do Módulo */}
              <div
                className={`soft-card border p-5 ${
                  allLessonsCompleted
                    ? isReviewCompleted
                      ? "border-success/20 bg-success/5"
                      : "border-primary/30 bg-primary/4"
                    : "opacity-60 border-border/50"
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
                      <h3 className="font-bold text-sm">Revisão do Módulo</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Consolide as lições estudadas antes do simulado avaliativo.
                      </p>
                    </div>

                    {allLessonsCompleted && !isReviewCompleted && (
                      <Button asChild size="sm" className="rounded-full w-full">
                        <Link
                          to="/modulos/$slug/aula/$lessonSlug"
                          params={{ slug, lessonSlug: "revisao" }}
                        >
                          Estudar revisão do módulo
                        </Link>
                      </Button>
                    )}

                    {isReviewCompleted && (
                      <div className="text-xs text-success font-medium flex items-center gap-1">
                        ✓ Revisão concluída
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Etapa 2: Simulado Final */}
              <div
                className={`soft-card border p-5 ${
                  isReviewCompleted
                    ? passed
                      ? "border-success/20 bg-success/5"
                      : "border-primary/30 bg-primary/4"
                    : "opacity-60 border-border/50"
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
                      <h3 className="font-bold text-sm">Simulado Final</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Teste seus conhecimentos. Exige 85% de acertos para liberação do
                        certificado.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <Button
                        asChild
                        size="sm"
                        variant={isReviewCompleted ? (passed ? "outline" : "default") : "secondary"}
                        className="rounded-full flex-1"
                      >
                        <Link to="/modulos/$slug/simulado" params={{ slug }}>
                          {passed
                            ? "Refazer simulado"
                            : user
                              ? "Iniciar simulado final"
                              : "🧪 Testar Simulado Livre"}
                        </Link>
                      </Button>
                    </div>

                    {passed && (
                      <div className="space-y-2">
                        <div className="text-xs text-success font-medium flex items-center gap-1">
                          ✓ Simulado aprovado com {bestScore}%
                        </div>
                        <Button
                          asChild
                          size="sm"
                          className="rounded-full w-full bg-success hover:bg-success/90"
                        >
                          <Link to="/certificados">
                            <Award className="size-4 mr-1.5" /> Ver Certificado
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

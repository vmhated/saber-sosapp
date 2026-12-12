import { Link } from "@tanstack/react-router";
import { PlayCircle, ChevronRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDuration } from "@/lib/platform";

interface ContinuarAprendendoCardProps {
  moduleTitle: string;
  lessonTitle: string;
  percent: number;
  completedCount: number;
  totalLessons: number;
  totalSeconds: number;
  moduleSlug: string;
  lessonSlug?: string;
  isQuiz?: boolean;
  /** Every lesson done and the quiz passed: nothing left to "continue". */
  isComplete?: boolean;
}

export function ContinuarAprendendoCard({
  moduleTitle,
  lessonTitle,
  percent,
  completedCount,
  totalLessons,
  totalSeconds,
  moduleSlug,
  lessonSlug,
  isQuiz,
  isComplete,
}: ContinuarAprendendoCardProps) {
  return (
    <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-foreground text-background dark:bg-card dark:text-foreground border border-transparent dark:border-border">
      <div className="card-pad grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-center lg:gap-10">
        <div className="min-w-0 space-y-5">
          <div className="space-y-1">
            <p className="text-sm font-semibold opacity-75">
              {isComplete ? "Módulo concluído" : "Continue de onde parou"}
            </p>
            <h2 className="text-balance break-words text-2xl font-extrabold leading-tight sm:text-3xl">
              {lessonTitle}
            </h2>
            {lessonTitle !== moduleTitle && (
              <p className="flex items-center gap-1.5 break-words pt-1 text-sm opacity-75">
                <BookOpen className="size-3.5 shrink-0" />
                <span>{moduleTitle}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
            <Button
              asChild
              size="lg"
              className="w-full sm:w-auto"
            >
              {isQuiz ? (
                <Link to="/modulos/$slug/simulado" params={{ slug: moduleSlug }}>
                  <PlayCircle /> Fazer simulado
                </Link>
              ) : lessonSlug ? (
                <Link
                  to="/modulos/$slug/aula/$lessonSlug"
                  params={{ slug: moduleSlug, lessonSlug }}
                >
                  <PlayCircle /> Continuar aula
                </Link>
              ) : (
                <Link to="/modulos/$slug" params={{ slug: moduleSlug }}>
                  <PlayCircle />
                  {isComplete ? "Rever módulo" : "Continuar módulo"}
                </Link>
              )}
            </Button>
            <Link
              to="/modulos/$slug"
              params={{ slug: moduleSlug }}
              className="flex min-h-11 items-center justify-center gap-1 rounded-md text-sm font-semibold opacity-80 outline-none transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-current"
            >
              Ver detalhes do módulo <ChevronRight className="size-4" />
            </Link>
          </div>
        </div>

        <div className="border-t border-current/15 pt-5 lg:border-l lg:border-t-0 lg:py-2 lg:pl-10">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-sm opacity-75">
                Progresso do módulo
              </p>
              <p className="mt-0.5 text-3xl font-extrabold leading-none tracking-tight tabular-nums">{percent}%</p>
            </div>
            <div className="text-right">
              <p className="text-sm opacity-75">Tempo de estudo</p>
              <p className="mt-0.5 text-lg font-bold tabular-nums">
                {formatDuration(totalSeconds)}
              </p>
            </div>
          </div>

          <Progress
            value={percent}
            className="mt-4 h-2 bg-current/15"
            aria-label="Progresso do módulo"
          />

          <p className="mt-2.5 text-sm tabular-nums opacity-75">
            {completedCount} de {totalLessons} aulas concluídas
          </p>
        </div>
      </div>
    </section>
  );
}

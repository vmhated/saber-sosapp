import { Link } from "@tanstack/react-router";
import { Check, ChevronRight, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ModuleState } from "@/hooks/use-platform";
import { cn } from "@/lib/utils";

type Status = "done" | "current" | "open" | "locked";

function statusOf(state: ModuleState, isCurrent: boolean): Status {
  const allLessons = state.lessons.length > 0 && state.completedCount >= state.lessons.length;
  if (state.passed && allLessons) return "done";
  if (!state.unlocked) return "locked";
  return isCurrent ? "current" : "open";
}

/** The learning path as one vertical line: each module is a stop, filled up to where the student is. */
export function ProfileTrail({ states }: { states: ModuleState[] }) {
  const currentIndex = states.findIndex((s) => statusOf(s, false) === "open");

  if (states.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum módulo publicado ainda.</p>;
  }

  return (
    <ol className="relative">
      {states.map((state, i) => {
        const status = statusOf(state, i === currentIndex);
        const isLast = i === states.length - 1;
        const previous = states[i - 1];
        const { module, lessons, completedCount, nextLesson, bestScore } = state;

        let detail: string;
        if (status === "done") detail = `Concluído com ${bestScore}% no simulado final.`;
        else if (status === "locked")
          detail = previous
            ? `Liberado ao concluir ${previous.module.title}.`
            : "Ainda não disponível.";
        else if (nextLesson) detail = `Próxima aula: ${nextLesson.title}`;
        else detail = "Aulas concluídas. Falta o simulado final.";

        return (
          <li
            key={module.id}
            className={cn("relative pl-14", !isLast && "pb-9")}
            aria-current={status === "current" ? "step" : undefined}
          >
            {!isLast && (
              <span
                aria-hidden
                className={cn(
                  "absolute left-[19px] top-11 bottom-1 w-0.5 rounded-full",
                  status === "done" ? "bg-primary" : "bg-border",
                )}
              />
            )}

            <span
              aria-hidden
              className={cn(
                "absolute left-0 top-0 grid size-10 place-items-center rounded-full text-sm font-bold tabular-nums",
                status === "done" && "bg-primary text-primary-foreground",
                status === "current" &&
                  "border-2 border-primary bg-background text-primary motion-safe:animate-trail-pulse",
                status === "open" && "border border-border bg-background text-foreground",
                status === "locked" &&
                  "border border-dashed border-border bg-background text-muted-foreground",
              )}
            >
              {status === "done" ? (
                <Check className="size-[18px]" strokeWidth={3} />
              ) : status === "locked" ? (
                <Lock className="size-4" />
              ) : (
                i + 1
              )}
            </span>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1">
                <h3
                  className={cn(
                    "text-base font-bold leading-snug",
                    status === "locked" && "text-muted-foreground",
                  )}
                >
                  <span className="sr-only">Módulo {i + 1}: </span>
                  {module.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  <span className="tabular-nums">
                    {completedCount} de {lessons.length} aulas
                  </span>
                  <span className="mx-2 text-border" aria-hidden>
                    /
                  </span>
                  {detail}
                </p>
                {(status === "current" || status === "open") && lessons.length > 0 && (
                  <div className="max-w-sm pt-1.5">
                    <div className="h-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${state.percent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {status === "current" ? (
                <Button asChild size="sm" className="shrink-0 self-start rounded-full">
                  {nextLesson ? (
                    <Link
                      to="/modulos/$slug/aula/$lessonSlug"
                      params={{ slug: module.slug, lessonSlug: nextLesson.slug }}
                    >
                      Continuar aula
                    </Link>
                  ) : (
                    <Link to="/modulos/$slug/simulado" params={{ slug: module.slug }}>
                      Fazer simulado
                    </Link>
                  )}
                </Button>
              ) : status !== "locked" ? (
                <Link
                  to="/modulos/$slug"
                  params={{ slug: module.slug }}
                  className="inline-flex shrink-0 items-center gap-0.5 self-start rounded-md text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {status === "done" ? "Rever módulo" : "Abrir módulo"}
                  <ChevronRight className="size-4" aria-hidden />
                </Link>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

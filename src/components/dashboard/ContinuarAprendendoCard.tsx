import { Link } from "@tanstack/react-router";
import { PlayCircle, ChevronRight, Clock, BookOpen } from "lucide-react";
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
    <section className="relative overflow-hidden rounded-2xl sm:rounded-[2rem] bg-foreground text-background shadow-premium dark:bg-card dark:text-foreground border border-border/10">
      <div className="grid gap-6 sm:gap-8 p-5 sm:p-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div className="relative z-10 space-y-4 sm:space-y-6">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-primary">
              {isComplete ? "Módulo concluído" : "Continue de onde parou"}
            </span>
            <h2 className="text-xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-[1.15] break-words">
              {lessonTitle}
            </h2>
            {lessonTitle !== moduleTitle && (
              <p className="text-xs sm:text-sm font-medium opacity-60 flex items-center gap-1.5 break-words">
                <BookOpen className="size-3.5 shrink-0" />
                <span>{moduleTitle}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <Button
              asChild
              size="lg"
              className="h-12 sm:h-14 rounded-full bg-primary px-6 sm:px-8 text-sm sm:text-base font-bold text-primary-foreground hover:bg-primary/90 w-full sm:w-auto shadow-md"
            >
              {isQuiz ? (
                <Link to="/modulos/$slug/simulado" params={{ slug: moduleSlug }}>
                  <PlayCircle className="mr-2 size-5" /> Fazer Simulado
                </Link>
              ) : lessonSlug ? (
                <Link
                  to="/modulos/$slug/aula/$lessonSlug"
                  params={{ slug: moduleSlug, lessonSlug }}
                >
                  <PlayCircle className="mr-2 size-5" /> Continuar Aula
                </Link>
              ) : (
                <Link to="/modulos/$slug" params={{ slug: moduleSlug }}>
                  <PlayCircle className="mr-2 size-5" />{" "}
                  {isComplete ? "Rever Módulo" : "Continuar Módulo"}
                </Link>
              )}
            </Button>
            <Link
              to="/modulos/$slug"
              params={{ slug: moduleSlug }}
              className="text-xs sm:text-sm font-bold opacity-70 hover:opacity-100 flex items-center justify-center sm:justify-start gap-1 transition-opacity py-1"
            >
              Ver detalhes do módulo <ChevronRight className="size-4" />
            </Link>
          </div>
        </div>

        <div className="relative rounded-2xl sm:rounded-3xl bg-background/5 p-4 sm:p-6 backdrop-blur-md border border-background/10 dark:bg-muted/30">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest opacity-60">
                Progresso do Módulo
              </p>
              <p className="text-3xl sm:text-4xl font-black tracking-tight mt-0.5">{percent}%</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] sm:text-xs font-bold opacity-60">Tempo acumulado</p>
              <p className="text-base sm:text-lg font-black flex items-center justify-end gap-1.5 mt-0.5 font-mono">
                <Clock className="size-3.5 sm:size-4 text-primary" />
                {formatDuration(totalSeconds)}
              </p>
            </div>
          </div>

          <Progress
            value={percent}
            className="mt-4 sm:mt-6 h-2 bg-background/10 dark:bg-background/20"
          />

          <div className="mt-4 sm:mt-6 flex items-center justify-between text-xs font-bold gap-2">
            <span className="opacity-60 uppercase tracking-widest text-[10px]">Aulas</span>
            <span className="rounded-full bg-primary/20 text-primary px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11px]">
              {completedCount} / {totalLessons} Concluídas
            </span>
          </div>
        </div>
      </div>

      {/* Decorative premium elements */}
      <div className="absolute -right-20 -top-20 size-64 rounded-full bg-primary/10 blur-[100px] pointer-events-none" />
      <div className="absolute -bottom-20 -left-20 size-64 rounded-full bg-primary/5 blur-[80px] pointer-events-none" />
    </section>
  );
}

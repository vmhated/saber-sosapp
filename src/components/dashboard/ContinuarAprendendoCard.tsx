import { Link } from "@tanstack/react-router";
import { PlayCircle, ChevronRight, Clock, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDuration } from "@/lib/platform";
import { cn } from "@/lib/utils";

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
}: ContinuarAprendendoCardProps) {
  return (
    <section className="relative overflow-hidden rounded-[2rem] bg-foreground text-background shadow-premium dark:bg-card dark:text-foreground border border-border/10">
      <div className="grid gap-8 p-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div className="relative z-10 space-y-6">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">Continue de onde parou</span>
            <h2 className="text-3xl font-black tracking-tighter sm:text-4xl leading-[1.1]">
              {lessonTitle}
            </h2>
            <p className="text-sm font-medium opacity-60 flex items-center gap-2">
              <BookOpen className="size-3.5" />
              {moduleTitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Button asChild size="lg" className="h-14 rounded-full bg-primary px-8 text-base font-bold text-primary-foreground hover:bg-primary/90 transition-all hover:scale-[1.02] active:scale-[0.98]">
              {isQuiz ? (
                <Link to="/modulos/$slug/simulado" params={{ slug: moduleSlug }}>
                  <PlayCircle className="mr-2 size-5" /> Fazer Simulado
                </Link>
              ) : (
                <Link to="/modulos/$slug/aula/$lessonSlug" params={{ slug: moduleSlug, lessonSlug: lessonSlug! }}>
                  <PlayCircle className="mr-2 size-5" /> Continuar Aula
                </Link>
              )}
            </Button>
            <Link 
              to="/modulos/$slug" 
              params={{ slug: moduleSlug }} 
              className="text-sm font-bold opacity-70 hover:opacity-100 flex items-center gap-1 transition-opacity"
            >
              Ver detalhes do módulo <ChevronRight className="size-4" />
            </Link>
          </div>
        </div>

        <div className="relative rounded-3xl bg-background/5 p-6 backdrop-blur-md border border-background/10 dark:bg-muted/30">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Progresso do Módulo</p>
              <p className="text-4xl font-black tracking-tighter mt-1">{percent}%</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold opacity-60">Tempo acumulado</p>
              <p className="text-lg font-black flex items-center justify-end gap-1.5 mt-0.5">
                <Clock className="size-4 text-primary" />
                {formatDuration(totalSeconds)}
              </p>
            </div>
          </div>
          
          <Progress value={percent} className="mt-6 h-2 bg-background/10 dark:bg-background/20" />
          
          <div className="mt-6 flex items-center justify-between text-xs font-bold">
            <span className="opacity-60 uppercase tracking-widest">Aulas</span>
            <span className="rounded-full bg-primary/20 text-primary px-3 py-1">
              {completedCount} / {totalLessons} Concluídas
            </span>
          </div>
        </div>
      </div>

      {/* Decorative premium elements */}
      <div className="absolute -right-20 -top-20 size-64 rounded-full bg-primary/10 blur-[100px]" />
      <div className="absolute -bottom-20 -left-20 size-64 rounded-full bg-primary/5 blur-[80px]" />
    </div>
  );
}

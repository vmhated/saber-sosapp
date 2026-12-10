import React from "react";
import { BookOpen, Award, Target, Clock, AlertCircle } from "lucide-react";

interface ProfileJourneyStatsProps {
  completedModulesCount: number;
  totalModulesCount: number;
  certificatesCount: number;
  avgQuizScore: number;
  studyTimeSeconds: number;
}

function formatStudyTimeSeconds(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0min";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes > 0 ? `${minutes}min` : ""}`.trim();
  }
  return `${minutes}min`;
}

export function ProfileJourneyStats({
  completedModulesCount,
  totalModulesCount,
  certificatesCount,
  avgQuizScore,
  studyTimeSeconds,
}: ProfileJourneyStatsProps) {
  const hasData =
    completedModulesCount > 0 || certificatesCount > 0 || avgQuizScore > 0 || studyTimeSeconds > 0;

  if (!hasData) {
    return (
      <div className="p-6 rounded-3xl border border-border bg-card/60 backdrop-blur-md space-y-2 text-center">
        <h3 className="font-extrabold text-sm text-foreground flex items-center justify-center gap-2">
          <BookOpen className="size-4 text-primary" /> Minha Jornada Educacional
        </h3>
        <div className="p-4 rounded-2xl bg-muted/40 text-muted-foreground text-xs font-semibold flex items-center justify-center gap-2">
          <AlertCircle className="size-4 text-primary shrink-0" />
          <span>
            Você ainda não possui dados suficientes. Comece suas primeiras aulas para construir seu
            histórico.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
          <BookOpen className="size-4 text-primary" /> Minha Jornada Educacional
        </h3>
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider font-mono">
          Métricas Reais
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Módulos Concluídos */}
        <div className="p-4 rounded-2xl border border-border bg-card/70 backdrop-blur-md space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
              Módulos Concluídos
            </span>
            <div className="size-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <BookOpen className="size-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-foreground font-mono">
              {completedModulesCount}
            </span>
            <span className="text-xs text-muted-foreground font-semibold">
              / {totalModulesCount}
            </span>
          </div>
        </div>

        {/* Card 2: Certificados Emitidos */}
        <div className="p-4 rounded-2xl border border-border bg-card/70 backdrop-blur-md space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
              Certificados
            </span>
            <div className="size-7 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Award className="size-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-foreground font-mono">{certificatesCount}</div>
        </div>

        {/* Card 3: Média nos Simulados */}
        <div className="p-4 rounded-2xl border border-border bg-card/70 backdrop-blur-md space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
              Média Simulados
            </span>
            <div className="size-7 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <Target className="size-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-foreground font-mono">
            {avgQuizScore > 0 ? `${avgQuizScore}%` : "—"}
          </div>
        </div>

        {/* Card 4: Tempo de Estudo Registrado */}
        <div className="p-4 rounded-2xl border border-border bg-card/70 backdrop-blur-md space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
              Tempo Registrado
            </span>
            <div className="size-7 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Clock className="size-4" />
            </div>
          </div>
          <div className="text-lg font-black text-foreground font-mono truncate">
            {formatStudyTimeSeconds(studyTimeSeconds)}
          </div>
        </div>
      </div>
    </div>
  );
}

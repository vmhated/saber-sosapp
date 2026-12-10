import React from "react";
import { TrendingUp, AlertCircle } from "lucide-react";
import { QuizAttempt } from "@/lib/platform";

interface ProfilePerformanceChartProps {
  attempts: QuizAttempt[];
}

export function ProfilePerformanceChart({ attempts = [] }: ProfilePerformanceChartProps) {
  // Sort attempts chronologically
  const sortedAttempts = [...attempts].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );

  const hasEnoughData = sortedAttempts.length >= 2;

  return (
    <div className="soft-card border border-border bg-card/70 backdrop-blur-md rounded-3xl p-6 space-y-4 shadow-xs">
      <div className="flex items-center justify-between">
        <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
          <TrendingUp className="size-4 text-emerald-500" /> Desempenho nos Simulados
        </h3>
        <span className="text-[11px] font-mono font-bold text-muted-foreground">
          {sortedAttempts.length} {sortedAttempts.length === 1 ? "Tentativa" : "Tentativas"}
        </span>
      </div>

      {!hasEnoughData ? (
        <div className="p-5 rounded-2xl bg-muted/40 text-center space-y-2">
          <AlertCircle className="size-6 text-muted-foreground mx-auto" />
          <p className="text-xs text-muted-foreground font-semibold max-w-sm mx-auto">
            Ainda não há dados suficientes para gerar o gráfico de evolução. Realize ao menos 2
            simulados na plataforma.
          </p>
        </div>
      ) : (
        <div className="space-y-4 pt-2">
          {/* Simple Clean Responsive Bar Chart */}
          <div className="h-40 flex items-end justify-between gap-2 border-b border-border pb-2 px-2">
            {sortedAttempts.slice(-6).map((attempt, idx) => {
              const scoreNum = Number(attempt.score) || 0;
              const isPassed = attempt.passed || scoreNum >= 85;

              return (
                <div
                  key={attempt.id || idx}
                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                >
                  <span className="text-[10px] font-mono font-bold text-foreground opacity-90 group-hover:scale-110 transition-transform">
                    {scoreNum}%
                  </span>

                  <div className="w-full max-w-[36px] bg-muted/50 rounded-t-xl overflow-hidden h-full flex items-end">
                    <div
                      className={`w-full rounded-t-xl transition-all duration-500 ${
                        isPassed
                          ? "bg-gradient-to-t from-emerald-600 to-emerald-400"
                          : "bg-gradient-to-t from-amber-600 to-amber-400"
                      }`}
                      style={{ height: `${Math.max(15, scoreNum)}%` }}
                    />
                  </div>

                  <span className="text-[9px] font-mono text-muted-foreground truncate w-full text-center">
                    S{idx + 1}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between text-[11px] text-muted-foreground font-medium">
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full bg-emerald-500" /> Aprovado (≥85%)
            </span>
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full bg-amber-500" /> Abaixo da Meta (&lt;85%)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

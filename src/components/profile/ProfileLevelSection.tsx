import React from "react";
import { Sparkles, CheckCircle2, Award, Zap, HelpCircle } from "lucide-react";
import { getLevelRankTitle, getXpProgressForLevel } from "./ProfileHero";
import { Progress } from "@/components/ui/progress";

interface ProfileLevelSectionProps {
  level: number;
  xp: number;
}

export function ProfileLevelSection({ level = 1, xp = 0 }: ProfileLevelSectionProps) {
  const rankTitle = getLevelRankTitle(level);
  const { nextLevelXp, progressPercent } = getXpProgressForLevel(xp, level);

  const xpRules = [
    { label: "Concluir aulas de módulos", value: "+50 XP" },
    { label: "Leitura completa de PDFs", value: "+30 XP" },
    { label: "Aprovação em simulado final", value: "+100 XP" },
    { label: "Concluir módulo completo", value: "+200 XP" },
    { label: "Manter sequência de estudos", value: "+20 XP/dia" },
  ];

  return (
    <div className="soft-card border border-border bg-card/70 backdrop-blur-md rounded-3xl p-6 space-y-5 shadow-xs">
      <div className="flex items-center justify-between">
        <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
          <Sparkles className="size-4 text-primary" /> Sistema de Níveis & Experiência
        </h3>
        <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-black">
          Nível {level}
        </span>
      </div>

      {/* Main Level Rank Box */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-primary/15 via-primary/5 to-transparent border border-primary/20 space-y-3">
        <div className="flex justify-between items-center">
          <div>
            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
              Título Atual
            </span>
            <h4 className="text-lg font-black text-foreground">{rankTitle}</h4>
          </div>
          <div className="size-10 rounded-2xl bg-primary/20 text-primary flex items-center justify-center font-black text-lg border border-primary/30">
            {level}
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-muted-foreground">Progresso até o Nível {level + 1}</span>
            <span className="font-mono text-primary">{xp} / {nextLevelXp} XP</span>
          </div>
          <Progress value={progressPercent} className="h-2.5 bg-background/50" />
        </div>
      </div>

      {/* How to Earn XP */}
      <div className="space-y-3 pt-1">
        <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Zap className="size-3.5 text-primary" /> Como Ganhar Experiência (XP)
        </span>

        <div className="grid gap-2">
          {xpRules.map((rule, idx) => (
            <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-muted/40 text-xs">
              <span className="font-semibold text-foreground flex items-center gap-2">
                <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
                {rule.label}
              </span>
              <span className="font-mono font-black text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                {rule.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

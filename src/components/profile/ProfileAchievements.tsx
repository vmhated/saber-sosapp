import React from "react";
import {
  Award,
  Lock,
  CheckCircle2,
  Sparkles,
  Flame,
  BookOpen,
  Target,
  ShieldCheck,
} from "lucide-react";
import { Achievement } from "@/lib/platform";

interface AchievementProgress {
  userAchievements: Achievement[];
  completedModulesCount: number;
  totalModulesCount: number;
  certificatesCount: number;
  highScore: number;
}

type ProfileAchievementsProps = AchievementProgress;

export interface AchievementDefinition {
  key: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  hint: string;
}

export const ALL_ACHIEVEMENTS: AchievementDefinition[] = [
  {
    key: "first_module",
    title: "Primeiro Módulo",
    description: "Concluiu seu primeiro módulo de primeiros socorros.",
    icon: <BookOpen className="size-5 text-amber-500" />,
    hint: "Conclua seu primeiro módulo para desbloquear.",
  },
  {
    key: "high_score",
    title: "Excelência no Simulado",
    description: "Atingiu 90% ou mais no simulado final de um módulo.",
    icon: <Target className="size-5 text-emerald-500" />,
    hint: "Obtenha nota igual ou superior a 90% em um simulado.",
  },
  {
    key: "certified_student",
    title: "Aluno Certificado",
    description: "Emitiu seu primeiro certificado educacional oficial.",
    icon: <ShieldCheck className="size-5 text-primary" />,
    hint: "Emitir seu primeiro certificado oficial no sistema.",
  },
  {
    key: "study_streak",
    title: "Sequência de Estudos",
    description: "Manteve frequência e constância de estudos na plataforma.",
    icon: <Flame className="size-5 text-orange-500" />,
    hint: "Estude por dias consecutivos para manter a sequência.",
  },
  {
    key: "final_master",
    title: "Formação Integral",
    description: "Concluiu integralmente todos os módulos do S.O.S Saber.",
    icon: <Sparkles className="size-5 text-amber-400" />,
    hint: "Conclua todos os módulos da grade curricular.",
  },
];

/** Single source for unlocked achievements, shared by the dashboard and the profile. */
export function getUnlockedAchievementKeys({
  userAchievements = [],
  completedModulesCount = 0,
  totalModulesCount = 0,
  certificatesCount = 0,
  highScore = 0,
}: AchievementProgress): Set<string> {
  const unlockedKeys = new Set<string>();

  // Mark unlocked from DB records
  userAchievements.forEach((a) => unlockedKeys.add(a.achievement_key));

  // Also auto-evaluate real progression thresholds
  if (completedModulesCount >= 1) unlockedKeys.add("first_module");
  if (certificatesCount >= 1) unlockedKeys.add("certified_student");
  if (highScore >= 90) unlockedKeys.add("high_score");
  if (totalModulesCount > 0 && completedModulesCount >= totalModulesCount)
    unlockedKeys.add("final_master");

  return unlockedKeys;
}

export function ProfileAchievements(props: ProfileAchievementsProps) {
  const unlockedKeys = getUnlockedAchievementKeys(props);

  return (
    <div className="soft-card border border-border bg-card/70 backdrop-blur-md rounded-3xl p-6 space-y-4 shadow-xs">
      <div className="flex items-center justify-between">
        <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
          <Award className="size-4 text-amber-500" /> Conquistas Educacionais
        </h3>
        <span className="text-xs font-mono font-bold text-muted-foreground">
          {unlockedKeys.size} de {ALL_ACHIEVEMENTS.length} Desbloqueadas
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
        {ALL_ACHIEVEMENTS.map((ach) => {
          const isUnlocked = unlockedKeys.has(ach.key);

          return (
            <div
              key={ach.key}
              className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                isUnlocked
                  ? "bg-card border-border shadow-xs"
                  : "bg-muted/30 border-dashed border-border opacity-70"
              }`}
            >
              <div
                className={`size-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  isUnlocked ? "bg-muted/80" : "bg-muted/50 text-muted-foreground"
                }`}
              >
                {isUnlocked ? ach.icon : <Lock className="size-4 text-muted-foreground" />}
              </div>

              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <h4 className="font-extrabold text-xs text-foreground break-words">
                    {ach.title}
                  </h4>
                  {isUnlocked && <CheckCircle2 className="size-3 text-emerald-500 shrink-0" />}
                </div>

                <p className="text-[11px] text-muted-foreground leading-snug">
                  {isUnlocked ? ach.description : ach.hint}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import React from "react";
import { User, Shield, Sparkles, Award, Edit3, MapPin, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AvatarUpload } from "./AvatarUpload";
import { formatDate } from "@/lib/platform";

interface ProfileHeroProps {
  userId: string;
  fullName: string | null;
  email: string | undefined;
  avatarUrl: string | null;
  roles: string[];
  level: number;
  xp: number;
  referenceCity?: string | null;
  createdAt?: string | null;
  onEditClick: () => void;
}

export function getLevelRankTitle(level: number): string {
  if (level >= 8) return "Especialista em APH";
  if (level >= 7) return "Socorrista Sênior";
  if (level >= 6) return "Socorrista Avançado";
  if (level >= 5) return "Socorrista Intermediário";
  if (level >= 4) return "Socorrista";
  if (level >= 3) return "Atendente de Emergência";
  if (level >= 2) return "Estudante de Socorro";
  return "Aprendiz de Socorrista";
}

export function getXpProgressForLevel(xp: number, level: number): { nextLevelXp: number; progressPercent: number } {
  const thresholds = [0, 200, 500, 900, 1400, 2000, 2800, 3800, 5000];
  const currentThreshold = thresholds[Math.min(level - 1, thresholds.length - 1)] || 0;
  const nextThreshold = thresholds[Math.min(level, thresholds.length - 1)] || currentThreshold + 1000;
  const currentLevelXp = Math.max(0, xp - currentThreshold);
  const xpNeeded = nextThreshold - currentThreshold;
  const progressPercent = Math.min(100, Math.round((currentLevelXp / Math.max(1, xpNeeded)) * 100));
  return { nextLevelXp: nextThreshold, progressPercent };
}

export function ProfileHero({
  userId,
  fullName,
  email,
  avatarUrl,
  roles,
  level = 1,
  xp = 0,
  referenceCity,
  createdAt,
  onEditClick,
}: ProfileHeroProps) {
  const rankTitle = getLevelRankTitle(level);
  const { nextLevelXp, progressPercent } = getXpProgressForLevel(xp, level);
  const displayName = fullName || email?.split("@")[0] || "Aluno S.O.S Saber";

  const isStaff = roles.some((r) => r === "super_admin" || r === "editor" || r === "moderator");

  return (
    <div className="soft-card border border-border bg-card/70 backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-md relative overflow-hidden space-y-6">
      {/* Subtle background ambient gradient */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
        {/* Avatar Upload Container */}
        <div className="shrink-0">
          <AvatarUpload
            userId={userId}
            currentAvatarUrl={avatarUrl}
            userName={displayName}
          />
        </div>

        {/* User Info & Identity */}
        <div className="space-y-3 text-center sm:text-left min-w-0 flex-1">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight truncate">
                {displayName}
              </h1>
              {isStaff ? (
                <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1">
                  <Shield className="size-3" /> Administrador
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-accent text-accent-foreground text-[10px] font-bold uppercase tracking-wider">
                  Aluno S.O.S Saber
                </span>
              )}
            </div>

            <p className="text-xs text-muted-foreground font-medium">{email}</p>
          </div>

          {/* Level & Rank Badge */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-black">
              <Sparkles className="size-3.5" /> Nível {level} • {rankTitle}
            </div>

            {referenceCity && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-muted text-muted-foreground text-xs font-semibold">
                <MapPin className="size-3 text-primary" /> {referenceCity}
              </span>
            )}

            {createdAt && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-muted/60 text-muted-foreground text-[11px] font-medium">
                <Calendar className="size-3" /> Membro desde {formatDate(createdAt)}
              </span>
            )}
          </div>

          {/* XP Progress Bar */}
          <div className="space-y-1.5 pt-2 max-w-md">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-muted-foreground text-[11px]">Progresso de XP</span>
              <span className="font-mono text-primary">
                {xp} / {nextLevelXp} XP
              </span>
            </div>
            <Progress value={progressPercent} className="h-2.5 bg-muted" />
            <p className="text-[11px] text-muted-foreground italic pt-0.5">
              "Você está evoluindo na sua formação educacional."
            </p>
          </div>
        </div>

        {/* Edit Button */}
        <div className="shrink-0 self-center sm:self-start">
          <Button
            variant="outline"
            size="sm"
            onClick={onEditClick}
            className="rounded-full text-xs font-bold gap-1.5 border-border hover:border-primary/50"
          >
            <Edit3 className="size-3.5" /> Editar Perfil
          </Button>
        </div>
      </div>
    </div>
  );
}

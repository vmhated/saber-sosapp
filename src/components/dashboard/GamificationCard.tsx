import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Award, Zap } from "lucide-react";

interface GamificationCardProps {
  name: string;
  avatarUrl?: string | null;
  level: number;
  xp: number;
  xpToNext: number;
  /** Progress inside the current level, 0–100. */
  progressPercent: number;
  isMaxLevel?: boolean;
}

export function GamificationCard({
  name,
  avatarUrl,
  level,
  xp,
  xpToNext,
  progressPercent,
  isMaxLevel,
}: GamificationCardProps) {
  const percent = progressPercent;
  const initials = name.slice(0, 2).toUpperCase();

  return (
    <div className="flex items-center gap-3 sm:gap-4 rounded-2xl sm:rounded-3xl bg-card p-3.5 sm:p-4 shadow-soft border border-border/50">
      <Avatar className="size-11 sm:size-12 border-2 border-primary/10 shrink-0">
        <AvatarImage src={avatarUrl ?? undefined} alt={name} />
        <AvatarFallback className="bg-primary/5 text-primary font-bold text-xs sm:text-sm">
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <h2 className="text-sm sm:text-base font-bold truncate max-w-[170px] xs:max-w-[200px] sm:max-w-none">
            Olá, {name} 👋
          </h2>
          <div className="flex items-center gap-1 shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold text-primary">
            <Award className="size-3" />
            NÍVEL {String(level).padStart(2, "0")}
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2 space-y-1 sm:space-y-1.5">
          <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-muted-foreground gap-1">
            <span className="flex items-center gap-1 shrink-0">
              <Zap className="size-2.5 sm:size-3 text-amber-500 fill-amber-500" /> {xp} XP
            </span>
            <span className="truncate">
              {isMaxLevel ? "Nível máximo" : `${xpToNext} XP para nv. ${level + 1}`}
            </span>
          </div>
          <Progress value={percent} className="h-1.5 bg-primary/5" />
        </div>
      </div>
    </div>
  );
}

import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initialsOf } from "@/lib/utils";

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
  const initials = initialsOf(name);

  return (
    <div className="flex items-center gap-4">
      <Avatar className="size-14 shrink-0 sm:size-16">
        <AvatarImage src={avatarUrl ?? undefined} alt="" />
        <AvatarFallback className="bg-primary/10 font-bold text-primary">{initials}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xl font-extrabold leading-tight tracking-tight sm:text-2xl">
          Olá, {name}
        </p>
        <Progress
          value={percent}
          className="mt-2.5 h-1.5 max-w-md"
          aria-label="Progresso no nível atual"
        />
        <p className="mt-1.5 flex max-w-md flex-wrap justify-between gap-x-3 text-sm text-muted-foreground">
          <span className="tabular-nums">
            <span className="font-semibold text-foreground">Nível {level}</span>, {xp} XP
          </span>
          <span className="tabular-nums">
            {isMaxLevel ? "Nível máximo" : `Faltam ${xpToNext} XP`}
          </span>
        </p>
      </div>
    </div>
  );
}

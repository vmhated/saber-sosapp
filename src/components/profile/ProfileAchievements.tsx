import { AchievementBadge } from "@/components/achievements/AchievementBadge";
import type { AchievementStatus } from "@/lib/gamification";
import { cn } from "@/lib/utils";

function progressLabel(a: AchievementStatus): string {
  if (a.unit === "percent") return `Melhor nota: ${a.current}% de ${a.target}%`;
  if (a.unit === "days") return `${a.current} de ${a.target} dias`;
  if (a.unit === "hours") return `${a.current} de ${a.target} horas`;
  return `${a.current} de ${a.target}`;
}

export function ProfileAchievements({ achievements }: { achievements: AchievementStatus[] }) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  // Unlocked first, so the page opens on what the student already earned.
  const ordered = [...achievements].sort((a, b) => Number(b.unlocked) - Number(a.unlocked));

  return (
    <section aria-labelledby="conquistas-title" className="space-y-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="conquistas-title" className="text-lg font-bold tracking-tight">
          Conquistas
        </h2>
        <span className="text-sm text-muted-foreground tabular-nums">
          {unlockedCount} de {achievements.length}
        </span>
      </div>

      <ul className="space-y-4">
        {ordered.map((a) => {
          const percent = a.target > 0 ? Math.round((a.current / a.target) * 100) : 0;
          return (
            <li key={a.key} className="flex items-start gap-3.5">
              <AchievementBadge achievementKey={a.key} unlocked={a.unlocked} size={44} />
              <div className="min-w-0 flex-1 pt-0.5">
                <p
                  className={cn(
                    "text-sm font-semibold leading-snug",
                    !a.unlocked && "text-muted-foreground",
                  )}
                >
                  {a.title}
                  <span className="sr-only">{a.unlocked ? " (desbloqueada)" : " (bloqueada)"}</span>
                </p>
                <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">
                  {a.unlocked ? a.description : a.hint}
                </p>
                {!a.unlocked && (
                  <div className="mt-2 flex items-center gap-2.5">
                    <div
                      className="h-1 flex-1 overflow-hidden rounded-full bg-muted"
                      role="progressbar"
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progresso: ${progressLabel(a)}`}
                    >
                      <div
                        className="h-full rounded-full bg-primary/60"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {progressLabel(a)}
                    </span>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

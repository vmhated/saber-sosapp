import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { AchievementBadge } from "@/components/achievements/AchievementBadge";
import { useCalmMotion } from "@/hooks/use-calm-motion";
import type { CelebrationEvent } from "@/lib/celebrations";
import { levelFromXp, xpForLevel, type AchievementStatus } from "@/lib/gamification";

export const CARD_MS = 5000;

interface CelebrationQueueProps {
  events: CelebrationEvent[];
  achievements: AchievementStatus[];
  /** Called once every card in `events` has been shown. */
  onDone: () => void;
}

/** One quiet card at a time, in the corner, for each new achievement or level. */
export function CelebrationQueue({ events, achievements, onDone }: CelebrationQueueProps) {
  const [index, setIndex] = useState(0);
  const calm = useCalmMotion();
  const current = events[index];

  useEffect(() => {
    if (!current) {
      if (events.length > 0) onDone();
      return;
    }
    const timer = setTimeout(() => setIndex((i) => i + 1), CARD_MS);
    return () => clearTimeout(timer);
  }, [current, events.length, onDone]);

  const enter = calm
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 16, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 8 },
      };

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 grid justify-items-center px-4 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:px-0"
    >
      {/* Cards share one grid cell, so the next one comes in while the last one fades out. */}
      <AnimatePresence>
        {current && (
          <motion.div
            key={index}
            {...enter}
            transition={{ duration: calm ? 0.2 : 0.35, ease: [0.23, 1, 0.32, 1] }}
            className="pointer-events-auto relative flex w-full [grid-area:1/1] max-w-sm items-center gap-4 overflow-hidden rounded-2xl border border-border bg-card p-4 pr-11 shadow-[0_24px_60px_-24px_rgb(60_8_6/0.45)]"
          >
            {current.kind === "achievement" ? (
              <AchievementCard
                achievement={achievements.find((a) => a.key === current.key)}
                calm={calm}
              />
            ) : (
              <LevelCard level={current.level} calm={calm} />
            )}
            <button
              type="button"
              onClick={() => setIndex((i) => i + 1)}
              aria-label="Fechar"
              className="absolute right-2 top-2 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The seal lands like a stamp; a single sheen crosses it afterwards. */
function Stamp({ calm, children }: { calm: boolean; children: React.ReactNode }) {
  return (
    <motion.span
      className="relative shrink-0 overflow-hidden rounded-full"
      initial={calm ? false : { scale: 1.25, rotate: -8, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.34, 1.4, 0.64, 1], delay: 0.1 }}
    >
      {children}
      {!calm && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-white/45"
          initial={{ x: 0 }}
          animate={{ x: "300%" }}
          transition={{ duration: 0.7, delay: 0.6, ease: "easeOut" }}
        />
      )}
    </motion.span>
  );
}

function AchievementCard({
  achievement,
  calm,
}: {
  achievement: AchievementStatus | undefined;
  calm: boolean;
}) {
  if (!achievement) return null;
  return (
    <>
      <Stamp calm={calm}>
        <AchievementBadge achievementKey={achievement.key} unlocked size={56} />
      </Stamp>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Conquista desbloqueada
        </p>
        <p className="mt-0.5 font-bold leading-snug">{achievement.title}</p>
        <p className="text-sm leading-snug text-muted-foreground">{achievement.description}</p>
      </div>
    </>
  );
}

function LevelCard({ level, calm }: { level: number; calm: boolean }) {
  const { title } = levelFromXp(xpForLevel(level));
  return (
    <>
      <Stamp calm={calm}>
        <span className="grid size-14 place-items-center rounded-full bg-primary text-xl font-extrabold text-primary-foreground tabular-nums">
          <motion.span
            initial={calm ? false : { y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.35, ease: [0.23, 1, 0.32, 1] }}
          >
            {level}
          </motion.span>
        </span>
      </Stamp>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Novo nível</p>
        <p className="mt-0.5 font-bold leading-snug">Nível {level}</p>
        <p className="text-sm leading-snug text-muted-foreground">{title}</p>
      </div>
    </>
  );
}

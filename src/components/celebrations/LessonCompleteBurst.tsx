import { useEffect } from "react";
import { motion } from "framer-motion";
import { useCalmMotion } from "@/hooks/use-calm-motion";

export const LESSON_BURST_MS = 1200;
const CALM_BURST_MS = 400;

/** A short, quiet "done": the check draws itself and the lesson's XP floats up. */
export function LessonCompleteBurst({ xp, onDone }: { xp: number; onDone: () => void }) {
  const calm = useCalmMotion();

  useEffect(() => {
    const timer = setTimeout(onDone, calm ? CALM_BURST_MS : LESSON_BURST_MS);
    return () => clearTimeout(timer);
    // Only once: re-renders of the page must not restart the countdown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      role="status"
      className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
    >
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          <motion.span
            className="grid size-20 place-items-center rounded-full bg-success text-white shadow-[0_16px_40px_-16px_rgb(21_128_61/0.6)]"
            initial={calm ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.35, ease: [0.34, 1.4, 0.64, 1] }}
          >
            <svg viewBox="0 0 24 24" className="size-10" aria-hidden>
              <motion.path
                d="M5 12.5l4.5 4.5L19 7.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={calm ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.4, delay: 0.2, ease: "easeOut" }}
              />
            </svg>
          </motion.span>
          <motion.span
            className="absolute -right-10 top-0 text-sm font-bold text-success tabular-nums"
            initial={calm ? false : { y: 8, opacity: 0 }}
            animate={calm ? { opacity: 1 } : { y: [8, -6, -18], opacity: [0, 1, 0] }}
            transition={{ duration: 1, delay: 0.3, times: [0, 0.4, 1], ease: "easeOut" }}
          >
            +{xp} XP
          </motion.span>
        </div>
        <p className="text-lg font-bold">Aula concluída</p>
      </div>
    </motion.div>
  );
}

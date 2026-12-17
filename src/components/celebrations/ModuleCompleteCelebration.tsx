import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Award } from "lucide-react";
import { AchievementBadge } from "@/components/achievements/AchievementBadge";
import { ecgPath } from "@/components/certificates/CertificateSheet";
import { useCalmMotion } from "@/hooks/use-calm-motion";
import { useCountUp } from "@/hooks/use-count-up";

const TRACE_WIDTH = 320;
const TRACE = ecgPath(TRACE_WIDTH, 36, [160]);
const xpFormat = new Intl.NumberFormat("pt-BR");

interface ModuleCompleteCelebrationProps {
  moduleTitle: string;
  score: number;
  xp: number;
}

/**
 * The biggest moment of the course: a flat line turns into a heartbeat, the certificate's seal
 * is stamped and the module's XP counts up. Still sober: no confetti, no sound.
 */
export function ModuleCompleteCelebration({
  moduleTitle,
  score,
  xp,
}: ModuleCompleteCelebrationProps) {
  const calm = useCalmMotion();
  const shownXp = useCountUp(xp, 1100);

  return (
    <div className="space-y-6 overflow-hidden rounded-3xl border border-success/25 bg-success/5 px-4 py-8 text-center sm:p-10">
      <svg
        viewBox={`0 0 ${TRACE_WIDTH} 72`}
        className="mx-auto h-16 w-full max-w-sm text-success"
        aria-hidden
      >
        <motion.path
          d={TRACE}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={calm ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }}
        />
      </svg>

      <motion.div
        className="mx-auto w-fit"
        initial={calm ? false : { scale: 1.35, rotate: -10, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.9, ease: [0.34, 1.4, 0.64, 1] }}
      >
        <AchievementBadge achievementKey="certified_student" unlocked size={88} />
      </motion.div>

      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold text-foreground md:text-3xl">Módulo concluído</h1>
        <p className="mx-auto max-w-md text-pretty leading-relaxed text-muted-foreground">
          Você concluiu {moduleTitle} com {score}% no simulado final.
        </p>
      </div>

      <motion.p
        className="text-3xl font-extrabold tabular-nums text-success"
        initial={calm ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 1.1 }}
      >
        +{xpFormat.format(shownXp)} XP
      </motion.p>

      <Link
        to="/certificados"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <Award className="size-4" aria-hidden />
        Ver certificado
      </Link>
    </div>
  );
}

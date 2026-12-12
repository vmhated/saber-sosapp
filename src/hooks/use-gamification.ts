import { useMemo } from "react";
import {
  useAchievements,
  useAttempts,
  useCertificates,
  useLearningPath,
  useProfile,
} from "@/hooks/use-platform";
import {
  evaluateAchievements,
  levelFromXp,
  xpBreakdown,
  xpInputFromStates,
} from "@/lib/gamification";

/** XP, level and achievements for the signed-in student, derived from real progress. */
export function useGamification() {
  const { states } = useLearningPath();
  const { data: profile } = useProfile();
  const { data: certificates } = useCertificates();
  const { data: attempts } = useAttempts();
  const { data: storedAchievements } = useAchievements();

  return useMemo(() => {
    const input = xpInputFromStates(states);
    const xp = xpBreakdown(input);
    const level = levelFromXp(xp.total);
    const highScore = (attempts ?? []).reduce((max, a) => Math.max(max, Number(a.score) || 0), 0);
    const streak = Math.max(
      Number((profile as any)?.longest_streak) || 0,
      Number(profile?.current_streak) || 0,
    );
    const achievements = evaluateAchievements({
      completedModules: input.modulesCompleted,
      totalModules: states.length,
      certificates: certificates?.length ?? 0,
      highScore,
      longestStreak: streak,
      unlockedKeys: new Set((storedAchievements ?? []).map((a) => a.achievement_key)),
    });
    return { input, xp, level, achievements, highScore };
  }, [states, profile, certificates, attempts, storedAchievements]);
}

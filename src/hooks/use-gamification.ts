import { useMemo } from "react";
import {
  useAchievements,
  useAttempts,
  useCertificates,
  useLearningPath,
  useProfile,
  useRole,
  useTesterOverrides,
} from "@/hooks/use-platform";
import {
  activeTesterOverrides,
  applyTesterOverrides,
  evaluateAchievements,
  levelFromXp,
  xpBreakdown,
  xpInputFromStates,
} from "@/lib/gamification";

/**
 * XP, level and achievements for the signed-in student, derived from real progress.
 * A tester sees the values chosen in the test mode instead (`overridden`).
 */
export function useGamification() {
  const { states, totalSeconds, isLoading: pathLoading } = useLearningPath();
  const profileQuery = useProfile();
  const certificatesQuery = useCertificates();
  const attemptsQuery = useAttempts();
  const achievementsQuery = useAchievements();
  const { roles, isTester, ready: rolesReady } = useRole();
  const testerQuery = useTesterOverrides();
  const profile = profileQuery.data;
  const certificates = certificatesQuery.data;
  const attempts = attemptsQuery.data;
  const storedAchievements = achievementsQuery.data;
  const testerRow = testerQuery.data;

  // Everything the numbers depend on has arrived, so they will not jump on the next render.
  const ready =
    rolesReady &&
    !pathLoading &&
    profileQuery.isSuccess &&
    certificatesQuery.isSuccess &&
    attemptsQuery.isSuccess &&
    achievementsQuery.isSuccess &&
    (!isTester || testerQuery.isSuccess);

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
      lessonsCompleted: input.lessonsCompleted,
      firstTryPass: (attempts ?? []).some((a) => a.passed && a.attempt_number === 1),
      studySeconds: totalSeconds,
      unlockedKeys: new Set((storedAchievements ?? []).map((a) => a.achievement_key)),
    });
    return {
      ...applyTesterOverrides(
        { input, xp, level, achievements, highScore },
        activeTesterOverrides(roles, testerRow),
      ),
      ready,
    };
  }, [states, totalSeconds, profile, certificates, attempts, storedAchievements, roles, testerRow, ready]);
}

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import {
  fetchAttempts,
  fetchCertificates,
  fetchLessons,
  fetchModules,
  fetchProgress,
  fetchProfile,
  fetchQuickReference,
  fetchRoles,
  fetchTips,
  qk,
  fetchAchievements,
  fetchInvites,
  fetchHistory,
  fetchTesterOverrides,
} from "@/lib/queries";
import type {
  Lesson,
  LessonProgress,
  Module,
  PlatformRole,
  QuizAttempt,
  Achievement,
} from "@/lib/platform";

export function useRole() {
  const { user, ready } = useAuth();
  const query = useQuery({
    queryKey: qk.role(user?.id),
    queryFn: () => fetchRoles(user!.id),
    enabled: !!user,
    staleTime: 60_000,
  });
  const roles: PlatformRole[] = query.data ?? (user ? ["student"] : []);
  return {
    roles,
    ready: ready && (!user || !query.isLoading),
    isStaff: roles.some((r) => r === "editor" || r === "moderator" || r === "super_admin"),
    isPublisher: roles.some((r) => r === "moderator" || r === "super_admin"),
    isSuperAdmin: roles.includes("super_admin"),
    isModerator: roles.includes("moderator"),
    isEditor: roles.includes("editor"),
    isTester: roles.includes("tester"),
  };
}

/** Ajustes do modo de teste; só é buscado para quem tem o cargo Testador. */
export function useTesterOverrides() {
  const { user } = useAuth();
  const { isTester } = useRole();
  return useQuery({
    queryKey: qk.testerOverrides(user?.id),
    queryFn: () => fetchTesterOverrides(user!.id),
    enabled: !!user && isTester,
    staleTime: 30_000,
  });
}

export function useModules(includeUnpublished = false) {
  return useQuery({
    queryKey: qk.modules(includeUnpublished),
    queryFn: () => fetchModules(includeUnpublished),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useLessons(moduleId?: string, includeUnpublished = false) {
  return useQuery({
    queryKey: [...qk.lessons(moduleId), includeUnpublished],
    queryFn: () => fetchLessons(moduleId, includeUnpublished),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useProgress() {
  const { user } = useAuth();
  return useQuery({
    queryKey: qk.progress(user?.id),
    queryFn: () => fetchProgress(user!.id),
    enabled: !!user,
    staleTime: 30_000,
  });
}

export function useAttempts() {
  const { user } = useAuth();
  return useQuery({
    queryKey: qk.attempts(user?.id),
    queryFn: () => fetchAttempts(user!.id),
    enabled: !!user,
    staleTime: 30_000,
  });
}

export function useCertificates() {
  const { user } = useAuth();
  return useQuery({
    queryKey: qk.certificates(user?.id),
    queryFn: () => fetchCertificates(user!.id),
    enabled: !!user,
    staleTime: 30_000,
  });
}

export function useTips(includeInactive = false) {
  return useQuery({
    queryKey: qk.tips(includeInactive),
    queryFn: () => fetchTips(includeInactive),
    staleTime: 60_000,
  });
}

export function useAchievements() {
  const { user } = useAuth();
  return useQuery({
    queryKey: qk.achievements(user?.id),
    queryFn: () => fetchAchievements(user!.id),
    enabled: !!user,
    staleTime: 60_000,
  });
}

export function useQuickReference(includeUnpublished = false) {
  return useQuery({
    queryKey: [...qk.quickRef(), includeUnpublished],
    queryFn: () => fetchQuickReference(includeUnpublished),
    staleTime: 60_000,
  });
}

export function useProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["profile", user?.id],
    queryFn: () => fetchProfile(user!.id),
    enabled: !!user,
    staleTime: 30_000,
  });
}

export function useInvites() {
  const { isSuperAdmin } = useRole();
  return useQuery({
    queryKey: qk.invites(),
    queryFn: () => fetchInvites(),
    enabled: isSuperAdmin,
  });
}

export function useHistory() {
  const { isSuperAdmin } = useRole();
  return useQuery({
    queryKey: qk.history(),
    queryFn: () => fetchHistory(),
    enabled: isSuperAdmin,
  });
}

export interface ModuleState {
  module: Module;
  lessons: Lesson[];
  completedCount: number;
  percent: number;
  unlocked: boolean;
  passed: boolean;
  bestScore: number;
  secondsSpent: number;
  nextLesson: Lesson | null;
  smartRecommendation: {
    type: "lesson" | "quiz" | "next_module" | "review";
    label: string;
    description: string;
    actionLabel: string;
    path: string;
    params?: Record<string, string>;
  } | null;
}

/** Combines modules, lessons, progress and attempts into the linear learning path. */
export function useLearningPath(includeUnpublished = false) {
  const modulesQuery = useModules(includeUnpublished);
  const lessonsQuery = useLessons(undefined, includeUnpublished);
  const progressQuery = useProgress();
  const attemptsQuery = useAttempts();

  const states = useMemo<ModuleState[]>(() => {
    const modules = modulesQuery.data ?? [];
    const lessons = lessonsQuery.data ?? [];
    const progress: LessonProgress[] = progressQuery.data ?? [];
    const attempts: QuizAttempt[] = attemptsQuery.data ?? [];
    const progressByLesson = new Map(progress.map((p) => [p.lesson_id, p]));

    let previousPassed = true;
    return modules.map((module) => {
      const moduleLessons = lessons
        .filter((l) => l.module_id === module.id)
        .sort((a, b) => a.order_index - b.order_index);
      const completedCount = moduleLessons.filter(
        (l) => progressByLesson.get(l.id)?.completed_at,
      ).length;
      const moduleAttempts = attempts.filter((a) => a.module_id === module.id);
      const bestScore = moduleAttempts.reduce((max, a) => Math.max(max, Number(a.score)), 0);
      const passed = moduleAttempts.some((a) => a.passed);
      const secondsSpent = progress
        .filter((p) => p.module_id === module.id)
        .reduce((sum, p) => sum + p.seconds_spent, 0);
      const totalSteps = moduleLessons.length + 1; // lessons + final quiz
      const percent =
        totalSteps === 0 ? 0 : Math.round(((completedCount + (passed ? 1 : 0)) / totalSteps) * 100);
      const unlocked = previousPassed;
      previousPassed = passed;
      const nextLesson =
        moduleLessons.find((l) => !progressByLesson.get(l.id)?.completed_at) ?? null;

      let smartRecommendation: ModuleState["smartRecommendation"] = null;
      if (nextLesson) {
        smartRecommendation = {
          type: "lesson",
          label: nextLesson.title,
          description: "Continue de onde parou",
          actionLabel: "Assistir aula",
          path: "/modulos/$slug/aula/$lessonSlug",
          params: { slug: module.slug, lessonSlug: nextLesson.slug },
        };
      } else if (!passed) {
        smartRecommendation = {
          type: "quiz",
          label: "Simulado Final",
          description: "Você concluiu todas as aulas deste módulo.",
          actionLabel: "Fazer simulado",
          path: "/modulos/$slug/simulado",
          params: { slug: module.slug },
        };
      } else if (passed && unlocked) {
        // Recommend next module if current is passed
        // This is handled in the final hook return if needed, but per-module we can say "Module Concluded"
      }

      return {
        module,
        lessons: moduleLessons,
        completedCount,
        percent,
        unlocked,
        passed,
        bestScore,
        secondsSpent,
        nextLesson,
        smartRecommendation,
      };
    });
  }, [modulesQuery.data, lessonsQuery.data, progressQuery.data, attemptsQuery.data]);

  const current =
    states.find((s) => s.unlocked && s.percent < 100) ??
    states.find((s) => s.unlocked) ??
    states[0] ??
    null;
  const totalSeconds = (progressQuery.data ?? []).reduce((sum, p) => sum + p.seconds_spent, 0);
  const overallPercent = states.length
    ? Math.round(states.reduce((sum, s) => sum + s.percent, 0) / states.length)
    : 0;

  return {
    states,
    current,
    totalSeconds,
    overallPercent,
    // Unlock state depends on progress and attempts, so wait for them too (disabled for visitors).
    isLoading:
      modulesQuery.isLoading ||
      lessonsQuery.isLoading ||
      progressQuery.isLoading ||
      attemptsQuery.isLoading,
  };
}

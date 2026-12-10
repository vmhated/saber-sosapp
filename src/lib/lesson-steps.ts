export const ACTIVE_LESSON_STEPS = ["video", "interaction"] as const;

export type ActiveLessonStep = (typeof ACTIVE_LESSON_STEPS)[number];

/**
 * Lessons now always follow the same two-step flow. Legacy step lists are
 * intentionally ignored so old Situações, Conteúdo and PDF records cannot
 * reappear in the student experience.
 */
export function getLessonRequiredSteps(): ActiveLessonStep[] {
  return [...ACTIVE_LESSON_STEPS];
}

/**
 * Study time needed to complete the video step. Must match the rule in the
 * `complete_lesson_step` database function: 80% of the duration, at least 30s.
 */
export function videoRequiredSeconds(durationSeconds: number | null | undefined): number {
  const duration = Number(durationSeconds) || 0;
  return duration > 0 ? Math.max(30, Math.floor(duration * 0.8)) : 30;
}

export function isRetiredLessonStep(step: string): boolean {
  return step === "situations" || step === "content" || step === "pdf";
}

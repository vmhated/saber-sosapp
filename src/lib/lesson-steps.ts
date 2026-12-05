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

export function isRetiredLessonStep(step: string): boolean {
  return step === "situations" || step === "content" || step === "pdf";
}

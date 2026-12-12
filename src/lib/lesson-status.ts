export type LessonStatus = "done" | "next" | "open" | "locked";

/** Status of each lesson, in order. The next lesson is the first one not completed. */
export function lessonStatuses(
  lessons: { id: string }[],
  completedIds: ReadonlySet<string>,
): LessonStatus[] {
  const completedCount = lessons.filter((lesson) => completedIds.has(lesson.id)).length;
  const nextId = lessons.find((lesson) => !completedIds.has(lesson.id))?.id;
  return lessons.map((lesson, index) => {
    if (completedIds.has(lesson.id)) return "done";
    if (lesson.id === nextId) return "next";
    return index > completedCount ? "locked" : "open";
  });
}

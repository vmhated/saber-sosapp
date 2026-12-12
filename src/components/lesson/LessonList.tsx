import { Link } from "@tanstack/react-router";
import { LessonThumb } from "@/components/lesson/LessonThumb";
import { lessonStatuses, type LessonStatus } from "@/lib/lesson-status";
import type { Lesson } from "@/lib/platform";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<LessonStatus, string> = {
  done: "concluída",
  next: "próxima",
  open: "disponível",
  locked: "bloqueada",
};

/** The lessons of a module in study order. Used by the trail, the module page and the lesson page. */
export function LessonList({
  moduleSlug,
  lessons,
  completedIds,
  currentLessonId,
  size = "sm",
}: {
  moduleSlug: string;
  lessons: Lesson[];
  completedIds: ReadonlySet<string>;
  /** The lesson on screen, if any. */
  currentLessonId?: string;
  /** `md` adds the lesson description. */
  size?: "sm" | "md";
}) {
  const statuses = lessonStatuses(lessons, completedIds);

  if (lessons.length === 0) {
    return (
      <p className="p-2 text-sm text-muted-foreground">As aulas deste módulo ainda não saíram.</p>
    );
  }

  return (
    <ol className="space-y-1">
      {lessons.map((lesson, index) => {
        const isCurrent = lesson.id === currentLessonId;
        const status = statuses[index];
        const locked = status === "locked" && !isCurrent;
        const highlighted = isCurrent || (!currentLessonId && status === "next");

        const content = (
          <>
            <LessonThumb
              lesson={lesson}
              status={isCurrent && status !== "done" ? "next" : status}
              className={size === "md" ? "w-24 sm:w-36" : "w-24"}
            />
            <span className="min-w-0 flex-1">
              <span
                className={cn(
                  "block text-xs font-medium",
                  isCurrent ? "text-primary" : "text-muted-foreground",
                )}
              >
                Aula {index + 1}
                {isCurrent ? ", você está aqui" : `, ${STATUS_LABEL[status]}`}
              </span>
              <span
                className={cn(
                  "mt-0.5 block text-sm font-bold leading-snug",
                  size === "md" && "sm:text-base",
                  locked && "font-semibold text-muted-foreground",
                )}
              >
                {lesson.title}
              </span>
              {size === "md" && lesson.description && (
                <span className="mt-0.5 hidden text-sm leading-snug text-muted-foreground sm:line-clamp-2">
                  {lesson.description}
                </span>
              )}
            </span>
          </>
        );
        const rowClass = "flex items-center gap-3 rounded-xl p-2 sm:gap-4";

        return (
          <li key={lesson.id}>
            {locked ? (
              <div className={rowClass}>{content}</div>
            ) : (
              <Link
                to="/modulos/$slug/aula/$lessonSlug"
                params={{ slug: moduleSlug, lessonSlug: lesson.slug }}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  rowClass,
                  "outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
                  highlighted ? "bg-primary/[0.07] hover:bg-primary/10" : "hover:bg-muted",
                )}
              >
                {content}
              </Link>
            )}
          </li>
        );
      })}
    </ol>
  );
}

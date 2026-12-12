import { useState } from "react";
import { Check, Lock, Play } from "lucide-react";
import type { LessonStatus } from "@/lib/lesson-status";
import type { Lesson } from "@/lib/platform";
import { cn } from "@/lib/utils";
import { youtubeThumbnail } from "@/lib/youtube";

/** Small 16:9 picture of the lesson, marked with its status. */
export function LessonThumb({
  lesson,
  status,
  className,
}: {
  lesson: Pick<Lesson, "cover_url" | "video_url">;
  status: LessonStatus;
  className?: string;
}) {
  const src = lesson.cover_url || youtubeThumbnail(lesson.video_url);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const locked = status === "locked";

  return (
    <span
      className={cn(
        "relative block aspect-video shrink-0 overflow-hidden rounded-lg bg-muted",
        className,
      )}
      aria-hidden
    >
      {src && src !== failedSrc && (
        <img
          src={src}
          alt=""
          width={320}
          height={180}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
          className={cn("size-full object-cover", locked && "opacity-35 grayscale")}
        />
      )}
      {status === "done" ? (
        <span className="absolute bottom-1 right-1 grid size-5 place-items-center rounded-full bg-success text-white ring-2 ring-card">
          <Check className="size-3" strokeWidth={3.5} />
        </span>
      ) : (
        <span className="absolute inset-0 grid place-items-center">
          <span
            className={cn(
              "grid size-8 place-items-center rounded-full",
              status === "next" && "bg-primary text-primary-foreground",
              status === "open" && "bg-black/60 text-white",
              locked && "bg-background/85 text-muted-foreground",
            )}
          >
            {locked ? (
              <Lock className="size-3.5" />
            ) : (
              <Play className="ml-0.5 size-3.5 fill-current" />
            )}
          </span>
        </span>
      )}
    </span>
  );
}

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, ChevronRight, VideoOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useWatchedVideo } from "@/hooks/use-watched-video";
import type { Lesson } from "@/lib/platform";
import { formatRemaining, requiredWatchSeconds } from "@/lib/video-watch";
import { extractYoutubeId, toYoutubeEmbedUrl } from "@/lib/youtube";

export interface StepResult {
  completed: boolean;
  /** Study time the server still asks for. Null when the step could not be saved. */
  remainingSeconds: number | null;
}

type Save =
  | { phase: "idle" | "saving" | "failed" | "saved" }
  /** The server wants more study time; confirms again when it runs out. */
  | { phase: "waiting"; seconds: number };

function formatClock(seconds: number): string {
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, "0")}`;
}

/** Lesson video. Watch time is counted while it plays and the step completes by itself. */
export function VideoStep({
  lesson,
  isCompleted,
  serverTracked,
  onComplete,
  onNext,
  children,
}: {
  lesson: Lesson;
  isCompleted: boolean;
  /** Visitors and previews are not saved, so watching is enough for them. */
  serverTracked: boolean;
  onComplete: () => Promise<StepResult>;
  onNext: () => void;
  /** Shown between the video and its progress. */
  children?: ReactNode;
}) {
  const videoId = extractYoutubeId(lesson.video_url);
  const video = useWatchedVideo(videoId, lesson.id, lesson.title);
  const [save, setSave] = useState<Save>({ phase: "idle" });
  const [confirmedByHand, setConfirmedByHand] = useState(false);

  const required = requiredWatchSeconds(lesson.video_duration_seconds, video.duration);
  const counting = !!videoId && (video.status === "tracking" || video.status === "loading");
  const reached = confirmedByHand || (counting && video.watched >= required);
  const done = isCompleted || save.phase === "saved" || (!serverTracked && reached);

  const confirm = useCallback(async () => {
    setSave({ phase: "saving" });
    const result = await onComplete();
    if (result.completed) setSave({ phase: "saved" });
    else if (result.remainingSeconds === null) setSave({ phase: "failed" });
    else setSave({ phase: "waiting", seconds: Math.max(1, result.remainingSeconds) });
  }, [onComplete]);

  useEffect(() => {
    if (serverTracked && reached && !done && save.phase === "idle") void confirm();
  }, [serverTracked, reached, done, save.phase, confirm]);

  useEffect(() => {
    if (save.phase !== "waiting") return;
    const timer = setTimeout(() => {
      if (save.seconds <= 1) void confirm();
      else setSave({ phase: "waiting", seconds: save.seconds - 1 });
    }, 1000);
    return () => clearTimeout(timer);
  }, [save, confirm]);

  const needsHand = !counting && !reached && !done;

  let heading: string;
  let detail: string;
  if (done) {
    heading = "Vídeo concluído";
    detail = "Agora responda à atividade para concluir a aula.";
  } else if (save.phase === "failed") {
    heading = "Seu progresso não foi salvo";
    detail = "Verifique a internet e tente de novo.";
  } else if (save.phase === "waiting") {
    heading = "Continue estudando mais um pouco";
    detail = `A atividade libera em ${formatRemaining(save.seconds)}.`;
  } else if (reached) {
    heading = "Salvando seu progresso";
    detail = "A atividade já vai ser liberada.";
  } else if (!videoId) {
    heading = "Esta aula está sem vídeo";
    detail = "Você pode seguir para a atividade.";
  } else if (needsHand) {
    heading = "A contagem automática não está disponível";
    detail = "Assista ao vídeo e confirme aqui quando terminar.";
  } else {
    heading = video.playing
      ? "Contando seu tempo"
      : video.watched > 0
        ? "Contagem pausada"
        : "Dê play para começar";
    const length =
      video.duration > 0 && !video.playing && video.watched === 0
        ? `O vídeo tem ${formatClock(video.duration)}. `
        : "";
    detail = `${length}Faltam ${formatRemaining(required - video.watched)} para liberar a atividade.`;
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <LessonVideo lesson={lesson} videoId={videoId} video={video} />

      {children}

      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 font-bold leading-snug">
              {done && <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />}
              {save.phase === "failed" && !done && (
                <AlertCircle className="size-5 shrink-0 text-destructive" aria-hidden />
              )}
              {heading}
            </p>
            <p className="mt-1 text-sm leading-relaxed tabular-nums text-muted-foreground">
              {detail}
            </p>
            {counting && !done && (
              <Progress
                value={Math.min(100, (video.watched / required) * 100)}
                className="mt-3 h-1.5"
                aria-label="Tempo de vídeo assistido"
              />
            )}
          </div>
          {needsHand ? (
            <Button onClick={() => setConfirmedByHand(true)} className="w-full shrink-0 sm:w-auto">
              {videoId ? "Já assisti ao vídeo" : "Continuar sem vídeo"}
            </Button>
          ) : save.phase === "failed" && !done ? (
            <Button onClick={() => void confirm()} className="w-full shrink-0 sm:w-auto">
              Tentar de novo
            </Button>
          ) : (
            <Button
              onClick={onNext}
              disabled={!done}
              variant={done ? "default" : "secondary"}
              className="w-full shrink-0 sm:w-auto"
            >
              Ir para a atividade <ChevronRight />
            </Button>
          )}
        </div>
        {/* The countdown above changes every second, so only the result is announced. */}
        <p role="status" className="sr-only">
          {done ? "Vídeo concluído. A atividade está liberada." : ""}
        </p>
      </div>
    </div>
  );
}

function LessonVideo({
  lesson,
  videoId,
  video,
}: {
  lesson: Lesson;
  videoId: string | null;
  video: ReturnType<typeof useWatchedVideo>;
}) {
  const frame =
    "relative -mx-4 aspect-video overflow-hidden sm:mx-0 sm:rounded-2xl [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:size-full";

  if (!videoId || video.status === "error") {
    return (
      <div
        className={`${frame} grid place-content-center justify-items-center gap-3 bg-muted p-6 text-center`}
      >
        <VideoOff className="size-8 text-muted-foreground" aria-hidden />
        <p className="text-sm font-semibold">
          {lesson.video_url
            ? "Não foi possível exibir este vídeo aqui."
            : "Nenhum vídeo cadastrado para esta aula."}
        </p>
        {lesson.video_url && (
          <Button asChild variant="outline" size="sm">
            <a href={lesson.video_url} target="_blank" rel="noreferrer">
              Abrir no YouTube
            </a>
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className={`${frame} bg-black`}>
      {video.status === "loading" && (
        <Skeleton className="absolute inset-0 rounded-none bg-white/10" />
      )}
      {video.status === "no-player" ? (
        <iframe
          src={toYoutubeEmbedUrl(lesson.video_url) ?? undefined}
          title={lesson.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <div ref={video.containerRef} className="absolute inset-0" />
      )}
    </div>
  );
}

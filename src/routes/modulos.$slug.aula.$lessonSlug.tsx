import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Check,
  Play,
  Pause,
  CheckCircle2,
  Circle,
  Lock,
  ChevronRight,
  AlertCircle,
  ArrowLeft,
  Target,
  ListChecks,
  Shield,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { Button } from "@/components/ui/button";
import { useLearningPath, useRole } from "@/hooks/use-platform";
import { useAuth } from "@/hooks/use-auth";
import {
  fetchLessonActivities,
  fetchModuleReview,
  fetchContentReferences,
  fetchLessonStepProgress,
  checkLessonActivity,
  startLesson,
  completeLessonStep,
  completeLesson,
  completeModuleReview,
} from "@/lib/queries";
import { EditContentButton } from "@/components/admin/EditContentButton";
import { getLessonRequiredSteps, videoRequiredSeconds } from "@/lib/lesson-steps";

function formatRemaining(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return minutes > 0 ? `${minutes} min ${rest.toString().padStart(2, "0")} s` : `${rest} s`;
}

function formatSlugLabel(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export const Route = createFileRoute("/modulos/$slug/aula/$lessonSlug")({
  staticData: { sitemap: true },
  head: ({ params }) => {
    const moduleName = formatSlugLabel(params.slug);
    const isReview = params.lessonSlug === "revisao";
    const lessonName = isReview ? `Revisão de ${moduleName}` : formatSlugLabel(params.lessonSlug);
    const url = `https://saber-sosapp.lovable.app/modulos/${params.slug}/aula/${params.lessonSlug}`;
    return {
      meta: [
        { title: `${lessonName} (${moduleName}) — S.O.S Saber` },
        {
          name: "description",
          content: `Aula "${lessonName}" do módulo ${moduleName}: vídeo e atividade prática de primeiros socorros.`,
        },
        { property: "og:title", content: `${lessonName} — ${moduleName} | S.O.S Saber` },
        {
          property: "og:description",
          content: `Estude ${lessonName} com vídeo e atividade prática no S.O.S Saber.`,
        },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: StudyPage,
});

function StudyPage() {
  const { slug, lessonSlug } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { isStaff, ready: roleReady } = useRole();
  const isAdminPreview =
    typeof window !== "undefined" &&
    window.location.search.includes("admin_preview=true") &&
    isStaff;
  const { states, isLoading: pathLoading } = useLearningPath(isAdminPreview);
  const state = states.find((item) => item.module.slug === slug);
  const isLocked = !!state && !state.unlocked && !isStaff;

  // Same sequential-unlock rule as the module page.
  useEffect(() => {
    if (pathLoading || !roleReady || !isLocked) return;
    toast.error("Este módulo está bloqueado. Conclua o módulo anterior primeiro.");
    navigate({ to: "/modulos", replace: true });
  }, [pathLoading, roleReady, isLocked, navigate]);
  const isRevisao = lessonSlug === "revisao";
  const lesson = state?.lessons.find((item) => item.slug === lessonSlug) ?? null;
  const requiredSteps = useMemo(() => getLessonRequiredSteps(), []);
  const [activeStep, setActiveStep] = useState<string>("video");

  const { data: moduleReview, isLoading: reviewLoading } = useQuery({
    queryKey: ["module-review", state?.module.id],
    queryFn: () => fetchModuleReview(state!.module.id),
    enabled: isRevisao && !!state?.module.id,
  });

  const { data: stepProgress, refetch: refetchStepProgress } = useQuery({
    queryKey: ["lesson-step-progress", user?.id, lesson?.id],
    queryFn: () => fetchLessonStepProgress(user!.id, lesson!.id),
    enabled: !isRevisao && !!user && !!lesson?.id,
  });

  const { data: databaseActivities } = useQuery({
    queryKey: ["lesson-activities", lesson?.id],
    queryFn: () => fetchLessonActivities(lesson!.id),
    enabled: !isRevisao && !!lesson?.id,
  });

  const { data: references } = useQuery({
    queryKey: [
      "content-references",
      !isRevisao ? "lesson" : "module",
      !isRevisao ? lesson?.id : state?.module.id,
    ],
    queryFn: () =>
      fetchContentReferences(
        !isRevisao ? "lesson" : "module",
        !isRevisao ? lesson!.id : state!.module.id,
      ),
    enabled: !!state?.module.id && (isRevisao || !!lesson?.id),
  });

  // Progress is saved only for logged-in students outside the admin preview.
  const canSave = !!user && !isAdminPreview;
  const lessonId = lesson?.id;
  const inFlightRef = useRef(false);
  const retryAtRef = useRef(0);
  const initialStepSetFor = useRef<string | null>(null);

  // Opening the lesson starts the server-side study clock used to validate the video step.
  useEffect(() => {
    inFlightRef.current = false;
    retryAtRef.current = 0;
    if (!canSave || !lessonId || isRevisao) return;
    startLesson(lessonId)
      .then(() => refetchStepProgress())
      .catch((error) => console.error("start_lesson failed", error));
  }, [canSave, lessonId, isRevisao, refetchStepProgress]);

  /** Completes a step on the server. Returns true when the step is (now) complete. */
  const handleStepComplete = useCallback(
    async (step: "video" | "interaction", manual = false): Promise<boolean> => {
      if (!lesson) return false;
      if (!canSave) return true;
      if (inFlightRef.current) return false;
      if (!manual && Date.now() < retryAtRef.current) return false;

      inFlightRef.current = true;
      try {
        const result = await completeLessonStep(lesson.id, step);
        if (!result.completed) {
          retryAtRef.current = Date.now() + Math.max(5, result.remaining_seconds) * 1000;
          toast.info(
            `Continue estudando: faltam ${formatRemaining(result.remaining_seconds)} para concluir o vídeo.`,
          );
          return false;
        }
        await refetchStepProgress();
        return true;
      } catch (error: any) {
        retryAtRef.current = Date.now() + 10_000;
        toast.error(error?.message ?? "Não foi possível salvar seu progresso.");
        return false;
      } finally {
        inFlightRef.current = false;
      }
    },
    [lesson, canSave, refetchStepProgress],
  );

  const handleFinishLesson = useCallback(async () => {
    if (!lesson || !state) return;
    if (!canSave) {
      if (!isAdminPreview) toast.info("Faça login para salvar seu progresso nas aulas.");
      navigate({ to: "/modulos/$slug", params: { slug } });
      return;
    }

    try {
      await completeLesson(lesson.id);
    } catch (error: any) {
      toast.error(error?.message ?? "Não foi possível concluir a aula.");
      return;
    }
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["lesson-step-progress", user!.id, lesson.id] }),
      qc.invalidateQueries({ queryKey: ["lesson-progress", user!.id] }),
      qc.invalidateQueries({ queryKey: ["step-progress", user!.id, state.module.id] }),
      qc.invalidateQueries({ queryKey: ["modules-eligibility", user!.id] }),
    ]);
    toast.success("Aula concluída.");
    navigate({ to: "/modulos/$slug", params: { slug } });
  }, [user, lesson, state, canSave, qc, navigate, slug, isAdminPreview]);

  // Open the first incomplete step once per lesson; later refetches must not move the student.
  useEffect(() => {
    if (isRevisao || !stepProgress || !lessonId) return;
    if (initialStepSetFor.current === lessonId) return;
    initialStepSetFor.current = lessonId;
    const firstIncomplete = requiredSteps.find(
      (step) => !stepProgress.some((item) => item.step === step && item.completed_at),
    );
    if (firstIncomplete) setActiveStep(firstIncomplete);
  }, [stepProgress, requiredSteps, isRevisao, lessonId]);

  if (pathLoading || !roleReady || isLocked || (isRevisao && reviewLoading)) {
    return (
      <AppShell>
        <PageSkeleton variant="lesson" label="Carregando aula" />
      </AppShell>
    );
  }

  if (!state) {
    return (
      <AppShell>
        <div className="flex h-64 flex-col items-center justify-center gap-4">
          <p className="text-muted-foreground">Módulo não encontrado.</p>
          <Button asChild>
            <Link to="/modulos">Voltar para módulos</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  if (isRevisao) {
    const completeReview = async () => {
      if (!canSave) {
        if (!isAdminPreview) toast.info("Faça login para salvar seu progresso.");
        navigate({ to: "/modulos/$slug", params: { slug } });
        return;
      }
      try {
        await completeModuleReview(state.module.id);
      } catch (error: any) {
        toast.error(error?.message ?? "Não foi possível concluir a revisão.");
        return;
      }
      await qc.invalidateQueries({ queryKey: ["step-progress", user!.id, state.module.id] });
      navigate({ to: "/modulos/$slug", params: { slug } });
    };

    const reviewData = moduleReview ?? {
      summary:
        "Revise os principais tópicos e algoritmos de ação deste módulo para consolidar seu aprendizado.",
      key_concepts: [
        "Reconhecimento Rápido: Verificar responsividade e respiração",
        "Ciclo de RCP: 30 compressões para 2 ventilações a cada ciclo",
        "Uso do DEA: Ligar o aparelho assim que estiver disponível e seguir instruções de voz",
      ],
      key_points: [
        "Frequência de compressão de 100 a 120 por minuto.",
        "Profundidade de compressão de pelo menos 5 cm.",
        "Permitir o retorno total do tórax após cada compressão.",
      ],
      common_mistakes: [
        "Interromper as compressões por mais de 10 segundos.",
        "Comprimir com frequência menor que 100/min ou maior que 120/min.",
        "Ventilar com excesso de força ou volume.",
      ],
      algorithm: [
        {
          step: 1,
          title: "Segurança do Local",
          description: "Verifique se a cena é segura para você e para a vítima.",
        },
        {
          step: 2,
          title: "Avaliar Responsividade",
          description:
            "Chame a vítima tocando nos ombros. Se não responder, peça ajuda e traga o DEA.",
        },
        {
          step: 3,
          title: "Checar Pulso e Respiração",
          description: "Avalie pulso e respiração simultaneamente por 5 a 10 segundos.",
        },
        {
          step: 4,
          title: "Iniciar RCP",
          description:
            "Se não houver respiração ou apenas 'gasping', inicie ciclos de 30 compressões e 2 ventilações.",
        },
        {
          step: 5,
          title: "Usar o DEA",
          description:
            "Ligue o DEA assim que chegar e siga as instruções para análise do ritmo e choque.",
        },
      ],
    };

    return (
      <AppShell>
        <div className="stack-page mx-auto max-w-4xl">
          <Link
            to="/modulos/$slug"
            params={{ slug }}
            className="-mb-4 -mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <ArrowLeft className="size-4" aria-hidden /> Voltar para o módulo
          </Link>
          <div className="space-y-3">
            <h1 className="text-[length:var(--text-fluid-2xl)] font-extrabold leading-tight">
              Revisão do módulo
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed">{reviewData.summary}</p>
          </div>

          <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
            <div className="soft-card card-pad">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <CheckCircle2 className="size-5 text-success" /> Conceitos essenciais
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
                {reviewData.key_concepts.map((concept, index) => (
                  <li key={index} className="flex gap-2.5">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-success" aria-hidden />
                    <span>{concept}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="soft-card card-pad">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Target className="size-5 text-primary" /> Pontos importantes
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
                {reviewData.key_points.map((point, index) => (
                  <li key={index} className="flex gap-2.5">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {reviewData.common_mistakes?.length > 0 && (
            <div className="card-pad rounded-2xl border border-destructive/20 bg-destructive/5">
              <h2 className="text-lg font-bold text-destructive flex items-center gap-2">
                <AlertCircle className="size-5" /> Erros comuns a evitar
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-foreground/80">
                {reviewData.common_mistakes.map((mistake, index) => (
                  <li key={index} className="flex gap-2.5">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-destructive" aria-hidden />
                    <span>{mistake}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {reviewData.algorithm?.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold tracking-tight flex items-center gap-2">
                <ListChecks className="size-5 text-primary" /> Passo a passo
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {reviewData.algorithm.map((stepItem, index) => (
                  <div
                    key={index}
                    className="flex gap-3.5 rounded-2xl border border-border bg-card p-4"
                  >
                    <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground font-extrabold shrink-0 text-sm">
                      {stepItem.step}
                    </span>
                    <div className="space-y-1">
                      <h3 className="font-bold text-foreground">{stepItem.title}</h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {stepItem.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <ReferenceList references={references} />
          <div className="flex justify-end border-t border-border pt-5">
            <Button onClick={completeReview} className="w-full sm:w-auto">
              Concluir revisão <ChevronRight />
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  if (!lesson) {
    return (
      <AppShell>
        <div className="flex h-64 flex-col items-center justify-center gap-4">
          <p className="text-muted-foreground">Aula não encontrada.</p>
          <Button asChild>
            <Link to="/modulos/$slug" params={{ slug }}>
              Voltar para o módulo
            </Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const getStepStatus = (step: string) => {
    const isCompleted =
      stepProgress?.some((item) => item.step === step && item.completed_at) ?? false;
    const stepIndex = requiredSteps.indexOf(step as "video" | "interaction");
    const isUnlocked = requiredSteps
      .slice(0, stepIndex)
      .every(
        (previous) =>
          stepProgress?.some((item) => item.step === previous && item.completed_at) ?? false,
      );
    return { isCompleted, isUnlocked };
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <EditContentButton type="lesson" id={lesson.id} moduleId={state.module.id} />
        {isAdminPreview && (
          <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="size-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground">
                <Shield className="size-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-primary">
                  Modo de visualização administrativa
                </p>
                <p className="text-xs text-muted-foreground">O progresso não será salvo.</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full border-primary/20 text-primary"
              onClick={() => window.close()}
            >
              Fechar Preview
            </Button>
          </div>
        )}

        <div className="-mb-3 -mt-2 flex flex-wrap items-center justify-between gap-x-4">
          <Link
            to="/modulos/$slug"
            params={{ slug }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <ArrowLeft className="size-4" aria-hidden /> Voltar para o módulo
          </Link>
          <div className="hidden text-sm text-muted-foreground sm:block">
            {state.module.title}
          </div>
        </div>

        <div>
          <h1 className="text-balance break-words text-2xl font-extrabold leading-tight sm:text-3xl">
            {lesson.title}
          </h1>
          {lesson.description && (
            <p className="mt-2 break-words text-pretty leading-relaxed text-muted-foreground">
              {lesson.description}
            </p>
          )}
        </div>

        <div className="border-b border-border">
          <div className="-mb-px flex">
            {requiredSteps.map((step) => {
              const { isCompleted, isUnlocked } = getStepStatus(step);
              const isActive = activeStep === step;
              return (
                <button
                  key={step}
                  onClick={() => isUnlocked && setActiveStep(step)}
                  disabled={!isUnlocked}
                  className={`flex items-center min-h-12 flex-1 justify-center gap-2 border-b-2 px-4 text-sm font-semibold transition-colors select-none outline-none focus-visible:bg-muted sm:flex-none ${isActive ? "border-primary text-primary" : isCompleted ? "border-transparent text-success" : isUnlocked ? "border-transparent text-muted-foreground hover:text-foreground" : "border-transparent text-muted-foreground/70 cursor-not-allowed"}`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="size-4 shrink-0" />
                  ) : isActive ? (
                    <Circle className="size-4 shrink-0 fill-primary/10" />
                  ) : (
                    <Lock className="size-4 shrink-0 opacity-60" />
                  )}
                  <span>{step === "video" ? "Vídeo" : "Atividade"}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="sm:card-pad sm:rounded-3xl sm:border sm:border-border sm:bg-card">
          {activeStep === "video" && (
            <VideoStep
              lesson={lesson}
              onComplete={(manual) => handleStepComplete("video", manual)}
              status={getStepStatus("video")}
              serverTracked={canSave}
              onNext={() => setActiveStep("interaction")}
            />
          )}
          {activeStep === "interaction" && (
            <InteractionStep
              lesson={lesson}
              databaseActivities={databaseActivities}
              onComplete={() => handleStepComplete("interaction", true)}
              status={getStepStatus("interaction")}
              onNext={handleFinishLesson}
            />
          )}
        </div>

        <ReferenceList references={references} />
      </div>
    </AppShell>
  );
}

function ReferenceList({ references }: { references: any[] | undefined }) {
  if (!references?.length) return null;
  return (
    <div className="mt-2 space-y-2 border-t border-border pt-5 text-sm leading-relaxed text-muted-foreground">
      <p className="flex items-center gap-1.5 font-semibold text-foreground">
        <Shield className="size-4" aria-hidden /> Referências científicas
      </p>
      <ul className="space-y-1">
        {references.map((reference) => (
          <li key={reference.id}>
            {reference.organization ? `[${reference.organization}] ` : ""}
            {reference.title}. {reference.source} ({reference.year}).{" "}
            {reference.url && (
              <a
                href={reference.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-primary"
              >
                Acessar link
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function toYoutubeEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const clean = url.trim();
  const embedMatch = clean.match(/youtube\.com\/embed\/([^?&]+)/);
  if (embedMatch) return `https://www.youtube.com/embed/${embedMatch[1]}?rel=0&modestbranding=1`;
  const regExp =
    /^.*(?:(?:youtu\.be\/|v\/|vi\/|u\/\w\/|embed\/|shorts\/)|(?:(?:watch)?\?v(?:i)?=|\&v(?:i)?=))([^#\&\?]*).*/;
  const match = clean.match(regExp);
  const id =
    match && match[1].length === 11
      ? match[1]
      : clean.length === 11 && /^[a-zA-Z0-9_-]{11}$/.test(clean)
        ? clean
        : null;
  return id ? `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1` : null;
}

function VideoStep({
  lesson,
  onComplete,
  status,
  serverTracked,
  onNext,
}: {
  lesson: any;
  onComplete: (manual?: boolean) => Promise<boolean>;
  status: any;
  serverTracked: boolean;
  onNext: () => void;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate] = useState(1);
  const [isConfirming, setIsConfirming] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<any>(null);
  const duration = lesson.video_duration_seconds || 300;
  // Same rule the server applies (80% of the video, at least 30s), capped to the timer length.
  const requiredTime = Math.min(videoRequiredSeconds(lesson.video_duration_seconds), duration);

  useEffect(() => {
    const saved = localStorage.getItem(`video-pos-${lesson.id}`);
    if (saved) setCurrentTime(Math.min(Number(saved), Math.max(0, duration - 5)));
  }, [lesson.id, duration]);

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentTime((previous) => {
          const next = previous + playbackRate;
          localStorage.setItem(`video-pos-${lesson.id}`, String(next));
          if (next >= requiredTime && !status.isCompleted) void onComplete();
          if (next >= duration) {
            setIsPlaying(false);
            clearInterval(intervalRef.current);
            return duration;
          }
          return next;
        });
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, playbackRate, duration, requiredTime, status.isCompleted, lesson.id, onComplete]);

  const formatTime = (seconds: number) =>
    `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60)
      .toString()
      .padStart(2, "0")}`;
  const reachedLocally = currentTime >= requiredTime;
  // Logged-in students advance only after the server confirms the step.
  const isCompletedAuto = status.isCompleted || (!serverTracked && reachedLocally);
  const awaitingServer = serverTracked && reachedLocally && !status.isCompleted;
  const confirmStep = async () => {
    setIsConfirming(true);
    try {
      await onComplete(true);
    } finally {
      setIsConfirming(false);
    }
  };
  const embedUrl = toYoutubeEmbedUrl(lesson.video_url);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Vídeo explicativo</h2>
        <span className="text-sm tabular-nums text-muted-foreground">
          Progresso: {Math.round((currentTime / duration) * 100)}%
        </span>
      </div>

      {embedUrl ? (
        <div
          ref={playerRef}
          className="relative -mx-4 aspect-video overflow-hidden bg-black sm:mx-0 sm:rounded-2xl"
        >
          <iframe
            key={embedUrl}
            className="absolute inset-0 h-full w-full"
            src={embedUrl}
            title={lesson.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      ) : lesson.video_url ? (
        <div className="aspect-video rounded-2xl border border-border bg-muted/40 flex flex-col items-center justify-center gap-3 text-center p-6">
          <AlertCircle className="size-8 text-muted-foreground" />
          <p className="text-sm font-bold">Não foi possível exibir este vídeo aqui.</p>
          <a
            href={lesson.video_url}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-bold text-primary underline"
          >
            Abrir vídeo no YouTube
          </a>
        </div>
      ) : (
        <div className="aspect-video rounded-2xl border border-dashed border-border bg-muted/30 flex flex-col items-center justify-center gap-2 text-center p-6">
          <Play className="size-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">Nenhum vídeo cadastrado para esta aula.</p>
        </div>
      )}

      <div className="flex flex-col items-stretch justify-between gap-2 text-sm sm:flex-row sm:items-center sm:gap-4">
        <div className="flex shrink-0 items-center justify-between sm:justify-start gap-3">
          <button
            type="button"
            onClick={() => setIsPlaying((value) => !value)}
            aria-label={
              isPlaying
                ? "Pausar contagem do tempo de estudo"
                : "Iniciar contagem do tempo de estudo"
            }
            className="flex min-h-11 items-center gap-2 rounded-full border border-border px-4 font-semibold outline-none transition-colors hover:border-primary/40 hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {isPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
            <span>{isPlaying ? "Pausar contagem" : "Contar tempo"}</span>
          </button>
          <span className="tabular-nums text-muted-foreground">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max={duration}
          value={currentTime}
          onChange={(event) => {
            const value = Number(event.target.value);
            setCurrentTime(value);
            localStorage.setItem(`video-pos-${lesson.id}`, String(value));
          }}
          aria-label="Progresso do tempo de estudo do vídeo"
          className="h-11 w-full cursor-pointer accent-primary sm:w-auto sm:flex-1"
        />
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-muted p-4 sm:flex-row sm:items-center">
        <div className="flex gap-2.5">
          <CheckCircle2
            className={`size-5 mt-0.5 shrink-0 ${isCompletedAuto ? "text-success" : "text-muted-foreground/60"}`}
          />
          <div>
            <p className="font-bold">Conclusão da etapa</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground" aria-live="polite">
              {isCompletedAuto
                ? "Etapa concluída. Avance para a atividade."
                : awaitingServer
                  ? "Confirmando seu tempo de estudo. Se ainda faltar tempo, continue assistindo e confirme de novo."
                  : "Assista ao vídeo com a contagem de tempo ativa para concluir esta etapa automaticamente."}
            </p>
          </div>
        </div>
        {awaitingServer ? (
          <Button
            onClick={confirmStep}
            loading={isConfirming}
            loadingText="Confirmando..."
            className="w-full shrink-0 sm:w-auto"
          >
            Confirmar conclusão
          </Button>
        ) : (
          <Button
            onClick={onNext}
            disabled={!isCompletedAuto}
            className="w-full shrink-0 sm:w-auto"
          >
            Ir para a atividade <ChevronRight />
          </Button>
        )}
      </div>
    </div>
  );
}

function InteractionStep({
  lesson,
  databaseActivities,
  onComplete,
  status,
  onNext,
}: {
  lesson: any;
  databaseActivities: any;
  onComplete: () => Promise<boolean>;
  status: any;
  onNext: () => Promise<void>;
}) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [revealed, setRevealed] = useState<{
    correct: boolean;
    correct_index: number;
    explanation: string | null;
  } | null>(null);
  const mockActivities = [
    {
      id: "act-1",
      prompt:
        "Você encontra uma pessoa deitada no chão, imóvel e aparentemente desacordada. Qual é a PRIMEIRA atitude a ser tomada antes de tocá-la?",
      options: [
        "Chamar a pessoa em voz alta e sacudir seus ombros.",
        "Avaliar a segurança do local/cena para garantir que você também não correrá riscos.",
        "Iniciar imediatamente as manobras de compressão torácica.",
        "Virar a pessoa de lado para evitar aspiração de secreções.",
      ],
      correct_index: 1,
      explanation:
        "A segurança do socorrista é sempre a prioridade número 1. Se a cena não for segura, você pode se tornar mais uma vítima.",
    },
  ];
  const activities = databaseActivities?.length > 0 ? databaseActivities : mockActivities;
  const activeActivity = activities[0];
  const isMock = !(databaseActivities?.length > 0);

  const handleSubmit = async () => {
    if (selectedIdx === null) return;
    setSubmitted(true);
    let result: { correct: boolean; correct_index: number; explanation: string | null };
    if (isMock) {
      result = {
        correct: selectedIdx === activeActivity.correct_index,
        correct_index: activeActivity.correct_index,
        explanation: activeActivity.explanation ?? null,
      };
    } else {
      try {
        result = await checkLessonActivity(activeActivity.id, selectedIdx);
      } catch {
        result = { correct: false, correct_index: -1, explanation: null };
      }
    }
    setRevealed(result);
    if (result.correct) await onComplete();
  };

  const finish = async () => {
    setIsFinishing(true);
    try {
      await onNext();
    } finally {
      setIsFinishing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-muted-foreground">
          Escolha a alternativa mais adequada para concluir a aula.
        </p>
        <h2 className="mt-2 text-pretty text-lg font-bold leading-snug tracking-tight sm:text-xl">
          {activeActivity.prompt}
        </h2>
      </div>
      <div className="space-y-2.5">
        {activeActivity.options.map((option: string, index: number) => {
          const isSelected = selectedIdx === index;
          const isCorrect = revealed ? index === revealed.correct_index : false;
          let style = "border-border bg-card text-foreground hover:border-primary/40";
          if (submitted) {
            if (isCorrect) style = "border-success bg-success/10 text-foreground";
            else if (isSelected) style =
                "border-destructive bg-destructive/10 text-foreground motion-safe:animate-nudge";
            else style = "border-border text-muted-foreground";
          } else if (isSelected)
            style = "border-primary bg-primary/5 text-foreground ring-1 ring-primary";
          return (
            <button
              key={index}
              onClick={() => !submitted && setSelectedIdx(index)}
              disabled={submitted}
              aria-pressed={isSelected}
              className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border p-3.5 text-left text-base leading-snug outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 sm:p-4 ${style}`}
            >
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold ${
                  isCorrect
                    ? "bg-success text-white"
                    : isSelected
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {isCorrect ? (
                  <Check className="size-4" strokeWidth={3} aria-label="Correta" />
                ) : revealed && isSelected ? (
                  <X className="size-4" strokeWidth={3} aria-label="Incorreta" />
                ) : (
                  String.fromCharCode(65 + index)
                )}
              </span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>

      {submitted && revealed && (
        <div
          role="status"
          className={`rounded-2xl border p-4 duration-300 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 ${revealed.correct ? "border-success/20 bg-success/5" : "border-destructive/20 bg-destructive/5"}`}
        >
          <p className="font-bold">
            {revealed.correct ? "Resposta correta" : "Resposta incorreta"}
          </p>
          <p className="mt-1 text-pretty leading-relaxed text-foreground/80">{revealed.explanation}</p>
          {!revealed.correct && (
            <Button
              variant="outline"
              className="mt-3 w-full sm:w-auto"
              onClick={() => {
                setSubmitted(false);
                setSelectedIdx(null);
                setRevealed(null);
              }}
            >
              Tentar novamente
            </Button>
          )}
        </div>
      )}

      <div className="flex justify-end border-t border-border pt-5">
        {!submitted ? (
          <Button onClick={handleSubmit} disabled={selectedIdx === null} className="w-full sm:w-auto">
            Confirmar resposta
          </Button>
        ) : (
          <Button
            onClick={finish}
            loading={isFinishing}
            loadingText="Concluindo..."
            disabled={!revealed?.correct && !status.isCompleted}
            className="w-full sm:w-auto"
          >
            Concluir aula <ChevronRight />
          </Button>
        )}
      </div>
    </div>
  );
}

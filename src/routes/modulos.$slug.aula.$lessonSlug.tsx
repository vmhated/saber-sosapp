import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Play,
  Pause,
  CheckCircle2,
  Circle,
  Lock,
  ChevronRight,
  AlertCircle,
  HelpCircle,
  ArrowLeft,
  Target,
  ListChecks,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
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
        <div className="flex h-64 items-center justify-center">
          <p className="text-muted-foreground">Carregando ambiente de estudos...</p>
        </div>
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
        <div className="max-w-4xl mx-auto space-y-8">
          <Link
            to="/modulos/$slug"
            params={{ slug }}
            className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            ← Voltar para o módulo
          </Link>
          <div className="space-y-4">
            <span className="rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-bold text-primary uppercase tracking-wider">
              Revisão de Aprendizado
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Revisão do Módulo
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed">{reviewData.summary}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="soft-card border border-border p-6 bg-card">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <CheckCircle2 className="size-5 text-success" /> Conceitos Essenciais
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                {reviewData.key_concepts.map((concept, index) => (
                  <li key={index} className="flex gap-2.5">
                    <span className="text-success font-bold shrink-0">•</span>
                    <span>{concept}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="soft-card border border-border p-6 bg-card">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Target className="size-5 text-primary" /> Pontos Importantes
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                {reviewData.key_points.map((point, index) => (
                  <li key={index} className="flex gap-2.5">
                    <span className="text-primary font-bold shrink-0">•</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {reviewData.common_mistakes?.length > 0 && (
            <div className="soft-card border border-destructive/20 bg-destructive/5 p-6">
              <h2 className="text-lg font-bold text-destructive flex items-center gap-2">
                <AlertCircle className="size-5" /> Erros Comuns a Evitar
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-foreground/80">
                {reviewData.common_mistakes.map((mistake, index) => (
                  <li key={index} className="flex gap-2.5">
                    <span className="text-destructive shrink-0">⚠️</span>
                    <span>{mistake}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {reviewData.algorithm?.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold tracking-tight flex items-center gap-2">
                <ListChecks className="size-5 text-primary" /> Algoritmo Passo a Passo
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {reviewData.algorithm.map((stepItem, index) => (
                  <div
                    key={index}
                    className="soft-card border border-border p-5 bg-card/40 flex gap-4"
                  >
                    <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground font-extrabold shrink-0 text-sm">
                      {stepItem.step}
                    </span>
                    <div className="space-y-1">
                      <h3 className="font-bold text-sm text-foreground">{stepItem.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {stepItem.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <ReferenceList references={references} />
          <div className="flex justify-end pt-4 border-t border-border">
            <Button onClick={completeReview} className="rounded-full px-8 font-bold">
              Concluir revisão do módulo <ChevronRight className="size-4 ml-1.5" />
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
      <div className="space-y-6">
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

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link
            to="/modulos/$slug"
            params={{ slug }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Voltar para o módulo
          </Link>
          <div className="text-xs font-bold text-muted-foreground uppercase">
            {state.module.title}
          </div>
        </div>

        <div>
          <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight break-words">
            {lesson.title}
          </h1>
          {lesson.description && (
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 break-words">
              {lesson.description}
            </p>
          )}
        </div>

        <div className="border-b border-border -mx-1 px-1">
          <div className="flex gap-1 sm:gap-2 overflow-x-auto pb-1">
            {requiredSteps.map((step) => {
              const { isCompleted, isUnlocked } = getStepStatus(step);
              const isActive = activeStep === step;
              return (
                <button
                  key={step}
                  onClick={() => isUnlocked && setActiveStep(step)}
                  disabled={!isUnlocked}
                  className={`flex items-center gap-1.5 sm:gap-2 border-b-2 px-3 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold transition-all shrink-0 select-none ${isActive ? "border-primary text-primary" : isCompleted ? "border-transparent text-success" : isUnlocked ? "border-transparent text-muted-foreground hover:text-foreground" : "border-transparent text-muted-foreground/40 cursor-not-allowed"}`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="size-4 shrink-0" />
                  ) : isActive ? (
                    <Circle className="size-4 shrink-0 animate-pulse fill-primary/10" />
                  ) : (
                    <Lock className="size-4 shrink-0 opacity-60" />
                  )}
                  <span>{step === "video" ? "Vídeo" : "Atividade"}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-h-[360px] sm:min-h-[400px] border border-border rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 bg-card/30 shadow-sm">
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
    <div className="border-t border-border pt-4 mt-6 text-xs text-muted-foreground space-y-1">
      <p className="font-semibold text-foreground/80 flex items-center gap-1">
        <Shield className="size-3.5" /> Referências Científicas e Revisão
      </p>
      <ul className="space-y-1">
        {references.map((reference) => (
          <li key={reference.id}>
            • {reference.organization ? `[${reference.organization}] ` : ""}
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base sm:text-lg font-bold">Vídeo Explicativo</h2>
        <span className="text-xs text-muted-foreground font-mono">
          Progresso: {Math.round((currentTime / duration) * 100)}%
        </span>
      </div>

      {embedUrl ? (
        <div
          ref={playerRef}
          className="relative aspect-video rounded-2xl bg-black overflow-hidden shadow-lg border border-border"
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

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card/50 p-3.5 sm:p-4 text-xs">
        <div className="flex shrink-0 items-center justify-between sm:justify-start gap-3">
          <button
            type="button"
            onClick={() => setIsPlaying((value) => !value)}
            aria-label={
              isPlaying
                ? "Pausar contagem do tempo de estudo"
                : "Iniciar contagem do tempo de estudo"
            }
            className="flex items-center gap-2 font-bold text-primary hover:opacity-80 transition-opacity"
          >
            {isPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
            <span>{isPlaying ? "Pausar contagem" : "Contar tempo"}</span>
          </button>
          <span className="text-muted-foreground font-mono">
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
          className="w-full sm:w-auto sm:flex-1 h-1.5 bg-muted rounded-full appearance-none cursor-pointer accent-primary focus:outline-none"
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-muted/40 border border-border">
        <div className="flex gap-2.5">
          <CheckCircle2
            className={`size-5 mt-0.5 shrink-0 ${isCompletedAuto ? "text-success" : "text-muted-foreground/60"}`}
          />
          <div>
            <p className="text-sm font-bold">Conclusão da etapa</p>
            <p className="text-xs text-muted-foreground">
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
            className="rounded-full shrink-0 w-full sm:w-auto"
          >
            Confirmar conclusão do vídeo
          </Button>
        ) : (
          <Button
            onClick={onNext}
            disabled={!isCompletedAuto}
            className="rounded-full shrink-0 w-full sm:w-auto"
          >
            Avançar para Atividade <ChevronRight className="size-4 ml-1" />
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
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-lg font-bold">Atividade de Fixação</h2>
        <p className="text-sm text-muted-foreground">
          Escolha a alternativa mais adequada para concluir a aula.
        </p>
      </div>
      <div className="soft-card border border-border p-5 bg-card">
        <h3 className="font-bold text-foreground leading-relaxed flex gap-2">
          <HelpCircle className="size-5 shrink-0 text-primary mt-0.5" />
          <span>{activeActivity.prompt}</span>
        </h3>
      </div>
      <div className="space-y-3">
        {activeActivity.options.map((option: string, index: number) => {
          const isSelected = selectedIdx === index;
          const isCorrect = revealed ? index === revealed.correct_index : false;
          let style = "border-border hover:bg-muted/30 text-foreground";
          if (submitted) {
            if (isCorrect) style = "border-success bg-success/10 text-success font-semibold";
            else if (isSelected) style = "border-destructive bg-destructive/10 text-destructive";
            else style = "border-border/50 opacity-60";
          } else if (isSelected)
            style = "border-primary bg-primary/5 text-primary font-semibold ring-2 ring-primary/20";
          return (
            <button
              key={index}
              onClick={() => !submitted && setSelectedIdx(index)}
              disabled={submitted}
              className={`w-full text-left p-4 rounded-2xl border text-sm transition-all flex gap-3 items-center ${style}`}
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-muted text-xs font-bold text-muted-foreground uppercase">
                {String.fromCharCode(65 + index)}
              </span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>

      {submitted && revealed && (
        <div
          className={`p-4 rounded-2xl border ${revealed.correct ? "border-success/20 bg-success/5" : "border-destructive/20 bg-destructive/5"}`}
        >
          <p className="text-xs font-bold uppercase tracking-wider">
            {revealed.correct ? "✓ Resposta Correta!" : "Resposta Incorreta"}
          </p>
          <p className="text-sm mt-1 leading-relaxed text-foreground/80">{revealed.explanation}</p>
          {!revealed.correct && (
            <Button
              variant="outline"
              size="sm"
              className="mt-3 rounded-full"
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

      <div className="flex justify-end pt-4 border-t border-border gap-3">
        {!submitted ? (
          <Button onClick={handleSubmit} disabled={selectedIdx === null} className="rounded-full">
            Confirmar Resposta
          </Button>
        ) : (
          <Button
            onClick={finish}
            loading={isFinishing}
            loadingText="Concluindo..."
            disabled={!revealed?.correct && !status.isCompleted}
            className="rounded-full"
          >
            Concluir aula <ChevronRight className="size-4 ml-1" />
          </Button>
        )}
      </div>
    </div>
  );
}

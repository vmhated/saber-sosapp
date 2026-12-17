import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Check, CheckCircle2, ChevronRight, AlertCircle, ArrowLeft, Shield, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { LessonList } from "@/components/lesson/LessonList";
import { LessonSteps } from "@/components/lesson/LessonSteps";
import { VideoStep, type StepResult } from "@/components/lesson/VideoStep";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLearningPath, useProgress, useRole } from "@/hooks/use-platform";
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
import { LessonCompleteBurst } from "@/components/celebrations/LessonCompleteBurst";
import { XP_RULES } from "@/lib/gamification";
import { getLessonRequiredSteps, type ActiveLessonStep } from "@/lib/lesson-steps";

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
  const { data: progress } = useProgress();
  const completedIds = useMemo(
    () => new Set((progress ?? []).filter((p) => p.completed_at).map((p) => p.lesson_id)),
    [progress],
  );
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
  const [activeStep, setActiveStep] = useState<ActiveLessonStep>("video");
  const [lessonFinished, setLessonFinished] = useState(false);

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

  const { data: databaseActivities, isLoading: activitiesLoading } = useQuery({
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
  const initialStepSetFor = useRef<string | null>(null);

  // Opening the lesson starts the server-side study clock used to validate the video step.
  useEffect(() => {
    inFlightRef.current = false;
    if (!canSave || !lessonId || isRevisao) return;
    startLesson(lessonId)
      .then(() => refetchStepProgress())
      .catch((error) => console.error("start_lesson failed", error));
  }, [canSave, lessonId, isRevisao, refetchStepProgress]);

  /** Completes a step on the server, or tells how much study time is still missing. */
  const handleStepComplete = useCallback(
    async (step: ActiveLessonStep): Promise<StepResult> => {
      const notSaved = { completed: false, remainingSeconds: null };
      if (!lessonId) return notSaved;
      if (!canSave) return { completed: true, remainingSeconds: 0 };
      if (inFlightRef.current) return notSaved;

      inFlightRef.current = true;
      try {
        const result = await completeLessonStep(lessonId, step);
        if (result.completed) await refetchStepProgress();
        return { completed: result.completed, remainingSeconds: result.remaining_seconds };
      } catch (error: any) {
        toast.error(error?.message ?? "Não foi possível salvar seu progresso.");
        return notSaved;
      } finally {
        inFlightRef.current = false;
      }
    },
    [lessonId, canSave, refetchStepProgress],
  );
  const completeVideo = useCallback(() => handleStepComplete("video"), [handleStepComplete]);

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
    // The burst says "done" and then goes back to the module, as the toast used to.
    setLessonFinished(true);
  }, [user, lesson, state, canSave, qc, navigate, slug, isAdminPreview]);

  // The lesson list moves between lessons without leaving this page.
  useEffect(() => setActiveStep("video"), [lessonId]);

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
            <ArrowLeft className="size-4 shrink-0" aria-hidden />
            <span className="sr-only">Voltar para o módulo </span>
            {state.module.title}
          </Link>
          <div className="space-y-3">
            <h1 className="text-[length:var(--text-fluid-2xl)] font-extrabold leading-tight">
              Revisão do módulo
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed">{reviewData.summary}</p>
          </div>

          <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
            <div className="soft-card card-pad">
              <h2 className="text-lg font-bold">Conceitos essenciais</h2>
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
              <h2 className="text-lg font-bold">Pontos importantes</h2>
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
                    <span
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-destructive"
                      aria-hidden
                    />
                    <span>{mistake}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {reviewData.algorithm?.length > 0 && (
            <div className="space-y-5">
              <h2 className="text-xl font-extrabold">Passo a passo</h2>
              <ol>
                {reviewData.algorithm.map((stepItem, index) => {
                  const isLast = index === reviewData.algorithm.length - 1;
                  return (
                    <li key={index} className={`relative pl-14 ${isLast ? "" : "pb-7"}`}>
                      {!isLast && (
                        <span
                          className="absolute bottom-0 left-[17px] top-5 w-0.5 bg-border"
                          aria-hidden
                        />
                      )}
                      <span className="absolute left-0 top-0 grid size-9 place-items-center rounded-full bg-primary text-sm font-bold tabular-nums text-primary-foreground ring-4 ring-background">
                        {stepItem.step}
                      </span>
                      <h3 className="pt-1.5 font-bold leading-snug">{stepItem.title}</h3>
                      <p className="mt-1 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
                        {stepItem.description}
                      </p>
                    </li>
                  );
                })}
              </ol>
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

  const isStepComplete = (step: ActiveLessonStep) =>
    stepProgress?.some((item) => item.step === step && item.completed_at) ?? false;
  const steps = requiredSteps.map((step, index) => ({
    step,
    isCompleted: isStepComplete(step),
    isUnlocked: requiredSteps.slice(0, index).every(isStepComplete),
  }));

  const lessonHeader = (
    <div className="space-y-4 sm:space-y-5">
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
      <LessonSteps steps={steps} activeStep={activeStep} onSelect={setActiveStep} />
    </div>
  );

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

        <Link
          to="/modulos/$slug"
          params={{ slug }}
          className="-mb-3 -mt-3 inline-flex min-h-11 items-center gap-1.5 self-start rounded-md text-sm font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <ArrowLeft className="size-4 shrink-0" aria-hidden />
          <span className="sr-only">Voltar para o módulo </span>
          {state.module.title}
        </Link>

        <div className="grid items-start gap-x-8 gap-y-8 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-6">
            {activeStep === "video" ? (
              <VideoStep
                key={lesson.id}
                lesson={lesson}
                isCompleted={isStepComplete("video")}
                serverTracked={canSave}
                onComplete={completeVideo}
                onNext={() => setActiveStep("interaction")}
              >
                {lessonHeader}
              </VideoStep>
            ) : (
              <div className="space-y-5 sm:space-y-6">
                {lessonHeader}
                {activitiesLoading ? (
                  <Skeleton className="h-80 w-full rounded-2xl" />
                ) : (
                  <InteractionStep
                    key={lesson.id}
                    databaseActivities={databaseActivities}
                    onComplete={() => handleStepComplete("interaction")}
                    isCompleted={isStepComplete("interaction")}
                    onNext={handleFinishLesson}
                  />
                )}
              </div>
            )}
            <ReferenceList references={references} />
          </div>

          <aside
            aria-labelledby="module-lessons"
            className="sm:soft-card max-sm:border-t max-sm:border-border max-sm:pt-5 sm:p-3"
          >
            <div className="flex items-baseline justify-between gap-3 sm:px-2 sm:pt-1.5">
              <h2 id="module-lessons" className="text-base font-bold">
                Aulas do módulo
              </h2>
              <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                {state.completedCount} de {state.lessons.length}
              </span>
            </div>
            <div className="mt-2 max-sm:-mx-2">
              <LessonList
                moduleSlug={slug}
                lessons={state.lessons}
                completedIds={completedIds}
                currentLessonId={lesson.id}
              />
            </div>
          </aside>
        </div>
      </div>
      {lessonFinished && (
        <LessonCompleteBurst
          xp={XP_RULES.lesson}
          onDone={() => navigate({ to: "/modulos/$slug", params: { slug } })}
        />
      )}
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

function InteractionStep({
  databaseActivities,
  onComplete,
  isCompleted,
  onNext,
}: {
  databaseActivities: any;
  onComplete: () => Promise<StepResult>;
  isCompleted: boolean;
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
    <div className="sm:soft-card sm:card-pad space-y-5">
      <div>
        <h2 className="text-pretty text-lg font-bold leading-snug tracking-tight sm:text-xl">
          {activeActivity.prompt}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">Escolha a alternativa mais adequada.</p>
      </div>
      <div className="space-y-2.5">
        {activeActivity.options.map((option: string, index: number) => {
          const isSelected = selectedIdx === index;
          const isCorrect = revealed ? index === revealed.correct_index : false;
          let style = "border-border bg-card text-foreground hover:border-primary/40";
          if (submitted) {
            if (isCorrect) style = "border-success bg-success/10 text-foreground";
            else if (isSelected)
              style =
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
          <p className="mt-1 text-pretty leading-relaxed text-foreground/80">
            {revealed.explanation}
          </p>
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
          <Button
            onClick={handleSubmit}
            disabled={selectedIdx === null}
            className="w-full sm:w-auto"
          >
            Confirmar resposta
          </Button>
        ) : (
          <Button
            onClick={finish}
            loading={isFinishing}
            loadingText="Concluindo..."
            disabled={!revealed?.correct && !isCompleted}
            className="w-full sm:w-auto"
          >
            Concluir aula <ChevronRight />
          </Button>
        )}
      </div>
    </div>
  );
}

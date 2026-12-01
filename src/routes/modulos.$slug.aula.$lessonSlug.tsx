import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Play, Pause, Volume2, CheckCircle2, Circle, Lock,
  ChevronRight, AlertCircle, FileText, Check, Clock, HelpCircle, ArrowLeft, BookOpen,
  Target, ListChecks, Shield, Loader2, ZoomIn, Lightbulb, ChevronLeft, Image as ImageIcon
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useLearningPath, useRole } from "@/hooks/use-platform";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Markdown } from "@/components/Markdown";
import { formatDuration } from "@/lib/platform";
import {
  fetchLessonSituations, fetchLessonActivities, fetchModuleReview,
  fetchContentReferences, fetchLessonStepProgress, upsertLessonStepProgress,
  upsertProgress, checkLessonActivity, fetchLessonSections, fetchLessonSubtopics, qk
} from "@/lib/queries";
import { EditContentButton } from "@/components/admin/EditContentButton";
import { getLessonPdfUrl } from "@/lib/cms.functions";
import { PdfViewer } from "@/components/PdfViewer";
import { useServerFn } from "@tanstack/react-start";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
        { name: "description", content: `Aula interativa "${lessonName}" do módulo ${moduleName}: vídeo, ilustrações educativas, leitura guiada e atividades práticas.` },
        { property: "og:title", content: `${lessonName} — ${moduleName} | S.O.S Saber` },
        { property: "og:description", content: `Estude ${lessonName} no módulo ${moduleName} de primeiros socorros.` },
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
  const { isStaff } = useRole();
  const isAdminPreview = typeof window !== "undefined" && window.location.search.includes("admin_preview=true") && isStaff;
  const { states, isLoading: pathLoading } = useLearningPath(isAdminPreview);
  const state = states.find((s) => s.module.slug === slug);

  const isRevisao = lessonSlug === "revisao";

  // Get active lesson
  const lesson = state?.lessons.find((l) => l.slug === lessonSlug) ?? null;

  // Queries for module review if this is the review route
  const { data: moduleReview, isLoading: reviewLoading } = useQuery({
    queryKey: ["module-review", state?.module.id],
    queryFn: () => fetchModuleReview(state!.module.id),
    enabled: isRevisao && !!state?.module.id,
  });

  // Queries for step progress (only for normal lessons)
  const { data: stepProgress, refetch: refetchStepProgress } = useQuery({
    queryKey: ["lesson-step-progress", user?.id, lesson?.id],
    queryFn: () => fetchLessonStepProgress(user!.id, lesson!.id),
    enabled: !isRevisao && !!user && !!lesson?.id,
  });

  // Queries for situations
  const { data: databaseSituations } = useQuery({
    queryKey: ["lesson-situations", lesson?.id],
    queryFn: () => fetchLessonSituations(lesson!.id),
    enabled: !isRevisao && !!lesson?.id,
  });

  // Queries for sections and subtopics
  const { data: sections, isLoading: sectionsLoading } = useQuery({
    queryKey: qk.lessonSections(lesson?.id || ""),
    queryFn: async () => {
      const sects = await fetchLessonSections(lesson!.id);
      // Fetch subtopics for each section in parallel
      const sectionsWithSubtopics = await Promise.all(sects.map(async (s) => {
        const subs = await fetchLessonSubtopics(s.id);
        return { ...s, subtopics: subs };
      }));
      return sectionsWithSubtopics;
    },
    enabled: !isRevisao && !!lesson?.id,
  });

  // Queries for activities
  const { data: databaseActivities } = useQuery({
    queryKey: ["lesson-activities", lesson?.id],
    queryFn: () => fetchLessonActivities(lesson!.id),
    enabled: !isRevisao && !!lesson?.id,
  });

  // Queries for references
  const { data: references } = useQuery({
    queryKey: ["content-references", !isRevisao ? "lesson" : "module", !isRevisao ? lesson?.id : state?.module.id],
    queryFn: () => fetchContentReferences(!isRevisao ? "lesson" : "module", !isRevisao ? lesson!.id : state!.module.id),
    enabled: !!state?.module.id && (isRevisao || !!lesson?.id),
  });

  // Local state for active step/tab
  const [activeStep, setActiveStep] = useState<string>("video");

  // Refetch learning path when steps are completed
  const handleStepComplete = useCallback(async (step: string, customSeconds?: number, payload = {}) => {
    if (!user || !lesson || !state) return;
    
    // Only count seconds for video and pdf steps
    const isTimeRelevant = step === "video" || step === "pdf";
    const secondsSpent: number = customSeconds !== undefined 
      ? customSeconds 
      : (isTimeRelevant ? (Number(lesson.video_duration_seconds) || 300) : 0);

    await upsertLessonStepProgress({
      userId: user.id,
      lessonId: lesson.id,
      moduleId: state.module.id,
      step,
      completed: true,
      secondsSpent, // Now strictly a number
      payload
    });

    // Also update main lesson progress with the new accumulated time
    const totalStepSeconds = (stepProgress?.reduce((acc: number, sp) => acc + (Number(sp.seconds_spent) || 0), 0) || 0) + secondsSpent;
    
    await upsertProgress({
      userId: user.id,
      lessonId: lesson.id,
      moduleId: state.module.id,
      secondsSpent: totalStepSeconds,
    });

    await refetchStepProgress();
    await qc.invalidateQueries({ queryKey: ["lesson-progress", user.id] });
  }, [user, lesson, state, stepProgress, refetchStepProgress, qc]);

  if (pathLoading || (isRevisao && reviewLoading)) {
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
          <Button asChild><Link to="/modulos">Voltar para módulos</Link></Button>
        </div>
      </AppShell>
    );
  }

  // RENDER MODULE REVIEW PAGE
  if (isRevisao) {
    const lastLesson = state.lessons[state.lessons.length - 1];

    const completeReviewMutation = async () => {
      if (!user || !state || !lastLesson) return;
      
      // Save step progress for 'module_review' on the last lesson of the module
      await upsertLessonStepProgress({
        userId: user.id,
        lessonId: lastLesson.id,
        moduleId: state.module.id,
        step: "module_review",
        completed: true
      });

      await qc.invalidateQueries({ queryKey: ["step-progress", user.id, state.module.id] });
      navigate({ to: "/modulos/$slug", params: { slug } });
    };

    const reviewData = moduleReview ?? {
      summary: "Revise os principais tópicos e algoritmos de ação deste módulo para consolidar seu aprendizado.",
      key_concepts: [
        "Reconhecimento Rápido: Verificar responsividade e respiração",
        "Ciclo de RCP: 30 compressões para 2 ventilações a cada ciclo",
        "Uso do DEA: Ligar o aparelho assim que estiver disponível e seguir instruções de voz"
      ],
      key_points: [
        "Frequência de compressão de 100 a 120 por minuto.",
        "Profundidade de compressão de pelo menos 5 cm.",
        "Permitir o retorno total do tórax após cada compressão."
      ],
      common_mistakes: [
        "Interromper as compressões por mais de 10 segundos.",
        "Comprimir com frequência menor que 100/min ou maior que 120/min.",
        "Ventilar com excesso de força ou volume."
      ],
      algorithm: [
        { step: 1, title: "Segurança do Local", description: "Verifique se a cena é segura para você e para a vítima." },
        { step: 2, title: "Avaliar Responsividade", description: "Chame a vítima tocando nos ombros. Se não responder, peça ajuda e traga o DEA." },
        { step: 3, title: "Checar Pulso e Respiração", description: "Avalie pulso e respiração simultaneamente por 5 a 10 segundos." },
        { step: 4, title: "Iniciar RCP", description: "Se não houver respiração ou apenas 'gasping', inicie ciclos de 30 compressões e 2 ventilações." },
        { step: 5, title: "Usar o DEA", description: "Ligue o DEA assim que chegar e siga as instruções para análise do ritmo e choque." }
      ]
    };

    return (
      <AppShell>
        <div className="max-w-4xl mx-auto space-y-8">
          <div>
            <Link to="/modulos/$slug" params={{ slug }} className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
              ← Voltar para o módulo
            </Link>
          </div>

          <div className="space-y-4">
            <span className="rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-bold text-primary uppercase tracking-wider">
              Revisão de Aprendizado
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Revisão do Módulo</h1>
            <p className="text-base text-muted-foreground leading-relaxed">
              {reviewData.summary}
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Conceitos Chave */}
            <div className="soft-card border border-border p-6 bg-card">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <CheckCircle2 className="size-5 text-success" /> Conceitos Essenciais
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                {reviewData.key_concepts.map((concept, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="text-success font-bold shrink-0">•</span>
                    <span>{concept}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Pontos Importantes */}
            <div className="soft-card border border-border p-6 bg-card">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Target className="size-5 text-primary" /> Pontos Importantes
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                {reviewData.key_points.map((point, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="text-primary font-bold shrink-0">•</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Erros Comuns */}
          {reviewData.common_mistakes && reviewData.common_mistakes.length > 0 && (
            <div className="soft-card border border-destructive/20 bg-destructive/5 p-6">
              <h2 className="text-lg font-bold text-destructive flex items-center gap-2">
                <AlertCircle className="size-5" /> Erros Comuns a Evitar
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-foreground/80">
                {reviewData.common_mistakes.map((mistake, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="text-destructive font-bold shrink-0">⚠️</span>
                    <span>{mistake}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Algoritmo de Ação */}
          {reviewData.algorithm && reviewData.algorithm.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold tracking-tight flex items-center gap-2">
                <ListChecks className="size-5 text-primary" /> Algoritmo Passo a Passo
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {reviewData.algorithm.map((stepItem, idx) => (
                  <div key={idx} className="soft-card border border-border p-5 bg-card/40 flex gap-4">
                    <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground font-extrabold shrink-0 text-sm">
                      {stepItem.step}
                    </span>
                    <div className="space-y-1">
                      <h3 className="font-bold text-sm text-foreground">{stepItem.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{stepItem.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Referências */}
          {references && references.length > 0 && (
            <div className="border-t border-border pt-6 mt-12 text-xs text-muted-foreground space-y-2">
              <p className="font-semibold text-foreground/80">Referências Científicas:</p>
              <ul className="space-y-1">
                {references.map((ref) => (
                  <li key={ref.id}>
                    • {ref.organization ? `[${ref.organization}] ` : ""}{ref.title}. {ref.source} ({ref.year}).{" "}
                    {ref.url && <a href={ref.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">Acessar link</a>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end pt-4 border-t border-border">
            <Button onClick={completeReviewMutation} className="rounded-full px-8 size-lg font-bold">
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
          <Button asChild><Link to="/modulos/$slug" params={{ slug }}>Voltar para o módulo</Link></Button>
        </div>
      </AppShell>
    );
  }

  // REQUIRED STEPS
  const requiredSteps = lesson.required_steps || ["video", "situations", "content", "interaction", "pdf"];

  // Auto-redirect to the first incomplete step when stepProgress loads
  useEffect(() => {
    if (stepProgress && requiredSteps.length > 0) {
      const firstIncomplete = requiredSteps.find(
        (step) => !stepProgress.some((sp) => sp.step === step && sp.completed_at)
      );
      if (firstIncomplete) {
        setActiveStep(firstIncomplete);
      }
    }
  }, [stepProgress, requiredSteps]);

  const getStepStatus = (step: string) => {
    const isCompleted = stepProgress?.some((sp) => sp.step === step && sp.completed_at) ?? false;
    const stepIdx = requiredSteps.indexOf(step);
    
    // Check if previous steps are completed
    const isUnlocked = requiredSteps.slice(0, stepIdx).every(
      (prev) => stepProgress?.some((sp) => sp.step === prev && sp.completed_at) ?? false
    );

    return { isCompleted, isUnlocked };
  };

  const pdfStatus = useMemo(() => {
    const step = "pdf";
    const isCompleted = stepProgress?.some((sp) => sp.step === step && sp.completed_at) ?? false;
    const stepIdx = requiredSteps.indexOf(step);
    
    // Check if previous steps are completed
    const isUnlocked = requiredSteps.slice(0, stepIdx).every(
      (prev) => stepProgress?.some((sp) => sp.step === prev && sp.completed_at) ?? false
    );

    return { isCompleted, isUnlocked };
  }, [stepProgress, requiredSteps]);

  const handlePdfComplete = useCallback(async (finalSeconds: number, finalPayload: any) => {
    if (!user || !lesson || !state) return;
    await handleStepComplete("pdf", finalSeconds, finalPayload);
    await upsertProgress({
      userId: user.id,
      lessonId: lesson.id,
      moduleId: state.module.id,
      completed: true,
      reachedEnd: true
    });
    await handleStepComplete("complete");
    qc.invalidateQueries({ queryKey: ["lesson-step-progress", user.id, lesson.id] });
    qc.invalidateQueries({ queryKey: ["lesson-progress", user.id] });
    navigate({ to: "/modulos/$slug", params: { slug } });
  }, [user, lesson, state, handleStepComplete, qc, navigate, slug]);

  // RENDER LESSON STUDY FLOW
  return (
    <AppShell>
      <div className="space-y-6">
        <EditContentButton type="lesson" id={lesson.id} moduleId={state.module.id} />
        {/* Admin Preview Banner */}
        {window.location.search.includes('admin_preview=true') && (
          <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4 flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex items-center gap-3">
              <div className="size-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground">
                <Shield className="size-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-primary">Modo de visualização administrativa</p>
                <p className="text-xs text-muted-foreground">Você está visualizando esta aula como um aluno. O progresso não será salvo.</p>
              </div>
            </div>
            <Button variant="outline" size="sm" className="rounded-full border-primary/20 text-primary" onClick={() => window.close()}>
              Fechar Preview
            </Button>
          </div>
        )}

        {/* Voltar e Título */}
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
          <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight break-words">{lesson.title}</h1>
          {lesson.description && <p className="text-xs sm:text-sm text-muted-foreground mt-1 break-words">{lesson.description}</p>}
        </div>

        {/* Stepper / Abas Lineares */}
        <div className="border-b border-border -mx-1 px-1">
          <div className="flex gap-1 sm:gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-muted">
            {requiredSteps.map((step) => {
              const { isCompleted, isUnlocked } = getStepStatus(step);
              const isActive = activeStep === step;

              let label = "";
              if (step === "video") label = "Vídeo";
              else if (step === "situations") label = "Situações";
              else if (step === "content") label = "Conteúdo";
              else if (step === "interaction") label = "Atividade";
              else if (step === "pdf") label = "Material PDF";

              return (
                <button
                  key={step}
                  onClick={() => isUnlocked && setActiveStep(step)}
                  disabled={!isUnlocked}
                  className={`flex items-center gap-1.5 sm:gap-2 border-b-2 px-3 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold transition-all shrink-0 select-none ${
                    isActive
                      ? "border-primary text-primary"
                      : isCompleted
                        ? "border-transparent text-success hover:text-success/90"
                        : isUnlocked
                          ? "border-transparent text-muted-foreground hover:text-foreground"
                          : "border-transparent text-muted-foreground/40 cursor-not-allowed"
                  }`}
                >
                  <span>
                    {isCompleted ? (
                      <CheckCircle2 className="size-3.5 sm:size-4 shrink-0" />
                    ) : isActive ? (
                      <Circle className="size-3.5 sm:size-4 shrink-0 animate-pulse fill-primary/10" />
                    ) : (
                      <Lock className="size-3.5 sm:size-4 shrink-0 opacity-60" />
                    )}
                  </span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ÁREA DE CONTEÚDO DA ETAPA ATIVA */}
        <div className="min-h-[360px] sm:min-h-[400px] border border-border rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 bg-card/30 backdrop-blur-md shadow-sm">
          {activeStep === "video" && (
            <VideoStep
              lesson={lesson}
              onComplete={() => handleStepComplete("video")}
              status={getStepStatus("video")}
              onNext={() => {
                const next = requiredSteps[requiredSteps.indexOf("video") + 1];
                if (next) setActiveStep(next);
              }}
            />
          )}

          {activeStep === "situations" && (
            <SituationsStep
              lesson={lesson}
              databaseSituations={databaseSituations}
              onComplete={() => handleStepComplete("situations")}
              status={getStepStatus("situations")}
              onNext={() => {
                const next = requiredSteps[requiredSteps.indexOf("situations") + 1];
                if (next) setActiveStep(next);
              }}
            />
          )}

          {activeStep === "content" && (
            <ContentStep
              lesson={lesson}
              sections={sections}
              onComplete={() => handleStepComplete("content")}
              status={getStepStatus("content")}
              onNext={() => {
                const next = requiredSteps[requiredSteps.indexOf("content") + 1];
                if (next) setActiveStep(next);
              }}
            />
          )}

          {activeStep === "interaction" && (
            <InteractionStep
              lesson={lesson}
              databaseActivities={databaseActivities}
              onComplete={() => handleStepComplete("interaction")}
              status={getStepStatus("interaction")}
              onNext={() => {
                const next = requiredSteps[requiredSteps.indexOf("interaction") + 1];
                if (next) setActiveStep(next);
              }}
            />
          )}

          {activeStep === "pdf" && (
            <PdfStep
              lesson={lesson}
              moduleId={state.module.id}
              userId={user!.id}
              onComplete={handlePdfComplete}
              status={pdfStatus}
            />
          )}
        </div>

        {/* Referências Científicas */}
        {references && references.length > 0 && (
          <div className="border-t border-border pt-4 mt-6 text-xs text-muted-foreground space-y-1">
            <p className="font-semibold text-foreground/80 flex items-center gap-1">
              <Shield className="size-3.5" /> Referências Científicas e Revisão
            </p>
            <ul className="space-y-1">
              {references.map((ref) => (
                <li key={ref.id}>
                  • {ref.organization ? `[${ref.organization}] ` : ""}{ref.title}. {ref.source} ({ref.year}).{" "}
                  {ref.url && <a href={ref.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">Acessar link</a>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </AppShell>
  );
}

// ----------------------------------------------------
// 1. VÍDEO STEP COMPONENT
// ----------------------------------------------------

/** Converts any YouTube URL/ID to a canonical embed URL, or returns null if invalid. */
function toYoutubeEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const clean = url.trim();
  // Already an embed URL
  const embedMatch = clean.match(/youtube\.com\/embed\/([^?&]+)/);
  if (embedMatch) return `https://www.youtube.com/embed/${embedMatch[1]}?rel=0&modestbranding=1`;
  // watch?v= or youtu.be/ or bare ID
  const regExp = /^.*(?:(?:youtu\.be\/|v\/|vi\/|u\/\w\/|embed\/|shorts\/)|(?:(?:watch)?\?v(?:i)?=|\&v(?:i)?=))([^#\&\?]*).*/;
  const match = clean.match(regExp);
  const id = match && match[1].length === 11 ? match[1] : (clean.length === 11 && /^[a-zA-Z0-9_-]{11}$/.test(clean) ? clean : null);
  return id ? `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1` : null;
}

function VideoStep({
  lesson, onComplete, status, onNext
}: {
  lesson: any; onComplete: () => Promise<void>; status: any; onNext: () => void
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const duration = lesson.video_duration_seconds || 300;
  const playerRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<any>(null);

  // Resume from last position saved in localStorage
  useEffect(() => {
    const saved = localStorage.getItem(`video-pos-${lesson.id}`);
    if (saved) {
      setCurrentTime(Math.min(Number(saved), duration - 5));
    }
  }, [lesson.id, duration]);

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentTime((prev) => {
          const next = prev + playbackRate;
          localStorage.setItem(`video-pos-${lesson.id}`, String(next));

          // Rule: 2 minutes left -> conclude automatically
          if (duration - next <= 120 && !status.isCompleted) {
            onComplete();
          }

          if (next >= duration) {
            setIsPlaying(false);
            clearInterval(intervalRef.current);
            return duration;
          }
          return next;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, playbackRate, duration, status.isCompleted, lesson.id]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrentTime(val);
    localStorage.setItem(`video-pos-${lesson.id}`, String(val));
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const toggleFullscreen = () => {
    if (!playerRef.current) return;
    if (!isFullscreen) {
      playerRef.current.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
    setIsFullscreen(!isFullscreen);
  };

  const isCompletedAuto = duration - currentTime <= 120 || status.isCompleted;
  const embedUrl = toYoutubeEmbedUrl(lesson.video_url);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base sm:text-lg font-bold">Vídeo Explicativo</h2>
        <span className="text-xs text-muted-foreground font-mono">Progresso: {Math.round((currentTime / duration) * 100)}%</span>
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

      {/* Controle de tempo de estudo */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card/50 p-3.5 sm:p-4 text-xs">
        <div className="flex items-center justify-between sm:justify-start gap-3">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? "Pausar contagem do tempo de estudo" : "Iniciar contagem do tempo de estudo"}
            className="flex items-center gap-2 font-bold text-primary hover:opacity-80 transition-opacity"
          >
            {isPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
            <span>{isPlaying ? "Pausar contagem" : "Contar tempo"}</span>
          </button>
          <span className="text-muted-foreground font-mono">{formatTime(currentTime)} / {formatTime(duration)}</span>
        </div>
        <input
          type="range"
          min="0"
          max={duration}
          value={currentTime}
          onChange={handleSeek}
          aria-label="Progresso do tempo de estudo do vídeo"
          className="w-full sm:w-1/2 h-1.5 bg-muted rounded-full appearance-none cursor-pointer accent-primary focus:outline-none"
        />
      </div>

      {/* Auto conclusion prompt */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-muted/40 border border-border">
        <div className="flex gap-2.5">
          <CheckCircle2 className={`size-5 mt-0.5 shrink-0 ${isCompletedAuto ? "text-success" : "text-muted-foreground/60"}`} />
          <div className="space-y-0.5">
            <p className="text-sm font-bold">Auto-conclusão da Etapa</p>
            <p className="text-xs text-muted-foreground">
              {isCompletedAuto
                ? "✓ Etapa concluída. Avance para a próxima."
                : `Assista o vídeo completo. A etapa será concluída automaticamente.`}
            </p>
          </div>
        </div>

        <Button
          onClick={onNext}
          disabled={!isCompletedAuto}
          className="rounded-full shrink-0 w-full sm:w-auto"
        >
          Avançar para Situações <ChevronRight className="size-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 2. SITUAÇÕES / ILUSTRAÇÕES STEP COMPONENT
// ----------------------------------------------------
function SituationsStep({
  lesson, databaseSituations, onComplete, status, onNext
}: {
  lesson: any; databaseSituations: any; onComplete: () => Promise<void>; status: any; onNext: () => void
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  const mockSituations = [
    {
      id: "mock-1",
      title: "Ilustração Educativa: Conduta de Emergência",
      scenario: "Entenda o sequenciamento correto das ações durante um socorro inicial de emergência.",
      image_url: null,
      caption: "Cena demonstrativa com as fases fundamentais da abordagem de primeiros socorros.",
      explanations: [
        { id: "e1", title: "Verifique a Segurança do Local", description: "Avalie o ambiente e certifique-se de que a área está totalmente segura para você e para a vítima." },
        { id: "e2", title: "Avalie o Estado da Vítima", description: "Toque nos ombros da pessoa e chame em voz alta para testar a responsividade e observar a respiração." },
        { id: "e3", title: "Acione Ajuda Especializada", description: "Ligue 192 (SAMU) ou peça para alguém próximo buscar o Desfibrilador Externo Automático (DEA)." }
      ],
      key_point: "O socorrista deve sempre garantir a própria segurança em primeiro lugar antes de iniciar qualquer tipo de manipulação."
    }
  ];

  const situations = databaseSituations && databaseSituations.length > 0 ? databaseSituations : mockSituations;
  const activeSituation = situations[currentIndex] || situations[0];

  // Auto-convert legacy 'elements' (hotspots) into explanations array if 'explanations' is absent
  const explanationsList: Array<{ id?: string; title: string; description: string }> = useMemo(() => {
    if (activeSituation?.explanations && activeSituation.explanations.length > 0) {
      return activeSituation.explanations;
    }
    if (activeSituation?.elements && activeSituation.elements.length > 0) {
      return activeSituation.elements.map((el: any) => ({
        id: el.id,
        title: el.name || "Elemento da Ilustração",
        description: el.info || "",
      }));
    }
    return [];
  }, [activeSituation]);

  // Mark step completed on view
  useEffect(() => {
    if (!status.isCompleted) {
      onComplete();
    }
  }, [currentIndex, status.isCompleted]);

  const hasMultiple = situations.length > 1;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Top Header & Gallery Nav */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="space-y-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-1.5">
            <ImageIcon className="size-3.5" /> Ilustração Educativa
          </span>
          <h2 className="text-lg sm:text-2xl font-black text-foreground break-words">{activeSituation.title}</h2>
        </div>

        {hasMultiple && (
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              aria-label="Ilustração anterior"
              className="rounded-full size-8 p-0"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-xs font-mono font-bold text-muted-foreground">
              {currentIndex + 1} / {situations.length}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentIndex((prev) => Math.min(situations.length - 1, prev + 1))}
              disabled={currentIndex >= situations.length - 1}
              aria-label="Próxima ilustração"
              className="rounded-full size-8 p-0"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Context / Scenario Description */}
      {(activeSituation.scenario || activeSituation.description) && (
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed font-medium break-words">
          {activeSituation.scenario || activeSituation.description}
        </p>
      )}

      {/* Hero Featured Image */}
      <div className="space-y-2">
        <div className="relative group w-full min-h-[220px] max-h-[380px] sm:max-h-[480px] bg-muted/40 rounded-2xl sm:rounded-3xl border border-border overflow-hidden flex items-center justify-center">
          {activeSituation.image_url ? (
            <img
              src={activeSituation.image_url}
              alt={activeSituation.title}
              className="w-full h-full max-h-[380px] sm:max-h-[480px] object-contain transition-transform duration-500 group-hover:scale-[1.01]"
            />
          ) : (
            <div className="p-8 sm:p-12 text-center space-y-2">
              <div className="size-12 sm:size-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                <ImageIcon className="size-6 sm:size-8" />
              </div>
              <p className="text-sm font-bold text-foreground">Ilustração Educativa</p>
              <p className="text-xs text-muted-foreground">Peça visual pedagógica para acompanhamento da aula.</p>
            </div>
          )}

          {/* Zoom Trigger Button */}
          {activeSituation.image_url && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setZoomOpen(true)}
              className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 rounded-full bg-background/95 hover:bg-background text-xs font-bold shadow-lg gap-1.5 border border-border backdrop-blur-sm"
            >
              <ZoomIn className="size-3.5 text-primary" /> Ampliar
            </Button>
          )}
        </div>

        {/* Caption */}
        {activeSituation.caption && (
          <p className="text-xs text-center text-muted-foreground italic px-2">
            {activeSituation.caption}
          </p>
        )}
      </div>

      {/* Editorial Explanations List ("O QUE ESTÁ ACONTECENDO?") */}
      {explanationsList.length > 0 && (
        <div className="space-y-4 sm:space-y-5 pt-2">
          <h3 className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
            <span className="size-2 rounded-full bg-primary" /> O que está acontecendo?
          </h3>

          <div className="space-y-3 sm:space-y-4">
            {explanationsList.map((item, idx) => (
              <div
                key={item.id || idx}
                className="flex items-start gap-3 sm:gap-4 p-3.5 sm:p-5 rounded-2xl bg-card border border-border/80 shadow-xs transition-colors hover:border-border"
              >
                <span className="flex items-center justify-center size-7 sm:size-8 rounded-xl bg-[#E53935]/15 text-[#E53935] font-black text-xs shrink-0 border border-[#E53935]/20">
                  {(idx + 1).toString().padStart(2, "0")}
                </span>
                <div className="space-y-1 pt-0.5 min-w-0 flex-1">
                  <h4 className="font-extrabold text-sm text-foreground break-words">{item.title}</h4>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed break-words">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Important Key Point Callout */}
      {(activeSituation.key_point || activeSituation.explanation) && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#E53935]/5 border border-[#E53935]/20 space-y-1.5 sm:space-y-2">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#E53935]">
            <Lightbulb className="size-4 shrink-0" /> Ponto Importante
          </div>
          <p className="text-xs sm:text-sm font-semibold text-foreground/90 leading-relaxed break-words">
            {activeSituation.key_point || activeSituation.explanation}
          </p>
        </div>
      )}

      {/* Action to Proceed */}
      <div className="flex justify-end pt-4 border-t border-border">
        <Button onClick={onNext} className="rounded-full px-7 font-bold text-xs shadow-md gap-1.5 w-full sm:w-auto">
          Avançar para Conteúdo <ChevronRight className="size-4" />
        </Button>
      </div>

      {/* Zoom Modal Dialog */}
      {zoomOpen && activeSituation.image_url && (
        <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
          <DialogContent className="max-w-5xl w-[95vw] max-h-[92vh] p-3 sm:p-4 flex flex-col items-center justify-center rounded-2xl sm:rounded-3xl bg-background border-border">
            <DialogHeader className="w-full flex flex-row items-center justify-between pb-2 border-b border-border">
              <DialogTitle className="text-xs sm:text-sm font-bold truncate max-w-[80%]">
                {activeSituation.title}
              </DialogTitle>
            </DialogHeader>
            <div className="w-full h-full min-h-[260px] max-h-[78vh] overflow-auto flex items-center justify-center p-1 sm:p-2">
              <img
                src={activeSituation.image_url}
                alt={activeSituation.title}
                className="max-w-full max-h-[75vh] object-contain rounded-xl"
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

// ----------------------------------------------------
// 3. CONTEÚDO STEP COMPONENT
// ----------------------------------------------------
function ContentStep({
  lesson, sections, onComplete, status, onNext
}: {
  lesson: any; sections: any; onComplete: () => Promise<void>; status: any; onNext: () => void
}) {
  const contentText = lesson.content_md || `
<h2>O que é?</h2>
<p>Primeiros socorros são as providências iniciais aplicadas à vítima em caso de acidente ou mal súbito, antes do atendimento médico especializado.</p>

<h2>Como agir no geral?</h2>
<ul>
<li><strong>Segurança do Local</strong>: Certifique-se de que a cena está segura para você e para os outros.</li>
<li><strong>Avaliação da Vítima</strong>: Toque e chame para avaliar responsividade.</li>
<li><strong>Solicitar Apoio</strong>: Ligue para o SAMU 192 se a situação exigir cuidados hospitalares ou suporte de vida.</li>
</ul>

<h2>O que evitar?</h2>
<ul>
<li>Não realize procedimentos sobre os quais você não tenha certeza técnica.</li>
<li>Não dê líquidos ou alimentos para pessoas inconscientes ou engasgadas.</li>
</ul>
  `;

  // Automatically trigger completion of this step upon loading/entering this view
  useEffect(() => {
    if (!status.isCompleted) {
      onComplete();
    }
  }, [lesson.id, status.isCompleted]);

  return (
    <div className="space-y-10">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-extrabold tracking-tight">Material de Estudo</h3>
        <span className="text-xs text-success font-bold flex items-center gap-1 bg-success/10 px-3 py-1 rounded-full uppercase">
          <Check className="size-3.5" /> Conteúdo Lido
        </span>
      </div>

      <div className="space-y-12">
        {/* Intro Section */}
        <div className="prose-lesson max-w-none">
          <Markdown source={contentText} />
        </div>

        {/* Dynamic Sections Hierarchy */}
        {sections && sections.length > 0 && (
          <div className="space-y-16">
            {sections.map((section: any, sIdx: number) => (
              <div key={section.id} className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700" style={{ animationDelay: `${sIdx * 100}ms` }}>
                <div className="relative">
                   <div className="absolute -left-4 top-0 bottom-0 w-1 bg-primary/20 rounded-full" />
                   <h4 className="text-2xl font-black tracking-tighter uppercase text-primary/80">
                     {String(sIdx + 1).padStart(2, '0')} — {section.title}
                   </h4>
                   {section.description && (
                     <p className="mt-2 text-muted-foreground font-medium">{section.description}</p>
                   )}
                </div>

                <div className="space-y-12 pl-4">
                  {section.subtopics?.map((subtopic: any, subIdx: number) => (
                    <div key={subtopic.id} className="group space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs border border-primary/20">
                          {subIdx + 1}
                        </div>
                        <h5 className="text-lg font-bold tracking-tight group-hover:text-primary transition-colors">
                          {subtopic.title}
                        </h5>
                      </div>
                      
                      {subtopic.image_url && (
                        <div className="rounded-3xl overflow-hidden border border-border/50 bg-accent/5 aspect-video md:aspect-[21/9] relative group/img">
                          <img 
                            src={subtopic.image_url} 
                            alt={subtopic.title} 
                            className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-105" 
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity" />
                        </div>
                      )}

                      <div className="prose-lesson max-w-none bg-card/50 p-6 rounded-3xl border border-border/40 shadow-sm">
                        <Markdown source={subtopic.content_html || subtopic.content_md || ""} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-muted/40 border border-border">
        <div className="flex gap-2.5">
          <Shield className="size-5 mt-0.5 shrink-0 text-primary" />
          <div className="space-y-0.5">
            <p className="text-sm font-bold">⚠️ Em uma emergência real</p>
            <p className="text-xs text-muted-foreground">
              Este conteúdo possui finalidade educacional e não substitui atendimento profissional.
            </p>
          </div>
        </div>
        <Button asChild variant="outline" size="sm" className="rounded-full border-primary/30 text-primary hover:bg-primary/5">
          <Link to="/consulta">
            🚨 Central de Emergência
          </Link>
        </Button>
      </div>

      <div className="flex justify-end pt-4">
        <Button onClick={onNext} className="rounded-full">
          Ir para Atividade <ChevronRight className="size-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 4. INTERAÇÃO / ATIVIDADE COMPONENT
// ----------------------------------------------------
function InteractionStep({
  lesson, databaseActivities, onComplete, status, onNext
}: {
  lesson: any; databaseActivities: any; onComplete: () => Promise<void>; status: any; onNext: () => void
}) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  // Answer key arrives only after the server checks the submission.
  const [revealed, setRevealed] = useState<{ correct: boolean; correct_index: number; explanation: string | null } | null>(null);

  const mockActivities = [
    {
      id: "act-1",
      prompt: "Você encontra uma pessoa deitada no chão, imóvel e aparentemente desacordada. Qual é a PRIMEIRA atitude a ser tomada antes de tocá-la?",
      options: [
        "Chamar a pessoa em voz alta e sacudir seus ombros.",
        "Avaliar a segurança do local/cena para garantir que você também não correrá riscos.",
        "Iniciar imediatamente as manobras de compressão torácica.",
        "Virar a pessoa de lado para evitar aspiração de secreções."
      ],
      correct_index: 1,
      explanation: "A segurança do socorrista é sempre a prioridade número 1. Se a cena não for segura, você pode se tornar mais uma vítima."
    }
  ];

  const activities = databaseActivities && databaseActivities.length > 0 ? databaseActivities : mockActivities;
  const activeActivity = activities[0];
  const isMock = !(databaseActivities && databaseActivities.length > 0);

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
    if (result.correct) onComplete();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h3 className="text-lg font-bold">Atividade de Fixação</h3>
        <p className="text-sm text-muted-foreground">
          Escolha a alternativa mais adequada para a situação descrita.
        </p>
      </div>

      <div className="soft-card border border-border p-5 bg-card">
        <h4 className="font-bold text-foreground leading-relaxed flex gap-2">
          <HelpCircle className="size-5 shrink-0 text-primary mt-0.5" />
          <span>{activeActivity.prompt}</span>
        </h4>
      </div>

      <div className="space-y-3">
        {activeActivity.options.map((option: string, idx: number) => {
          const isSelected = selectedIdx === idx;
          const isCorrect = revealed ? idx === revealed.correct_index : false;
          
          let btnStyle = "border-border hover:bg-muted/30 text-foreground";
          if (submitted) {
            if (isCorrect) {
              btnStyle = "border-success bg-success/10 text-success font-semibold";
            } else if (isSelected) {
              btnStyle = "border-destructive bg-destructive/10 text-destructive";
            } else {
              btnStyle = "border-border/50 opacity-60";
            }
          } else if (isSelected) {
            btnStyle = "border-primary bg-primary/5 text-primary font-semibold ring-2 ring-primary/20";
          }

          return (
            <button
              key={idx}
              onClick={() => !submitted && setSelectedIdx(idx)}
              disabled={submitted}
              className={`w-full text-left p-4 rounded-2xl border text-sm transition-all flex gap-3 items-center ${btnStyle}`}
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-muted text-xs font-bold text-muted-foreground uppercase">
                {String.fromCharCode(65 + idx)}
              </span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>

      {submitted && revealed && (
        <div className={`p-4 rounded-2xl border ${
          revealed.correct
            ? "border-success/20 bg-success/5 text-success-foreground" 
            : "border-destructive/20 bg-destructive/5 text-destructive-foreground"
        }`}>
          <p className="text-xs font-bold uppercase tracking-wider">
            {revealed.correct ? "✓ Resposta Correta!" : "❌ Resposta Incorreta"}
          </p>
          <p className="text-sm mt-1 leading-relaxed text-foreground/80">{revealed.explanation}</p>
        </div>
      )}

      <div className="flex justify-end pt-4 border-t border-border gap-3">
        {!submitted ? (
          <Button
            onClick={handleSubmit}
            disabled={selectedIdx === null}
            className="rounded-full"
          >
            Confirmar Resposta
          </Button>
        ) : (
          <Button
            onClick={onNext}
            disabled={!revealed?.correct && !status.isCompleted}
            className="rounded-full"
          >
            Avançar para PDF <ChevronRight className="size-4 ml-1" />
          </Button>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 5. MATERIAL PDF STEP COMPONENT
// ----------------------------------------------------
// ----------------------------------------------------
// 5. MATERIAL PDF STATS HEADER COMPONENT (ISOLATED TIMER)
// ----------------------------------------------------
interface PdfStatsHeaderProps {
  currentPage: number;
  totalPages: number;
  viewedPages: Set<number>;
  secondsSpentRef: React.MutableRefObject<number>;
  lastPageTimeRef: React.MutableRefObject<number>;
  isActive: boolean;
}

function PdfStatsHeader({
  currentPage,
  totalPages,
  viewedPages,
  secondsSpentRef,
  lastPageTimeRef,
  isActive
}: PdfStatsHeaderProps) {
  const [localSeconds, setLocalSeconds] = useState(secondsSpentRef.current);

  // Synchronize localSeconds when initial progress loads or ref updates externally
  useEffect(() => {
    setLocalSeconds(secondsSpentRef.current);
  }, [secondsSpentRef.current]);

  useEffect(() => {
    if (!isActive) return;

    const interval = setInterval(() => {
      secondsSpentRef.current += 1;
      if (currentPage === totalPages) {
        lastPageTimeRef.current += 1;
      }
      setLocalSeconds(secondsSpentRef.current);
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive, currentPage, totalPages, secondsSpentRef, lastPageTimeRef]);

  const validTotal = Math.max(1, totalPages);
  const validViewedPages = Array.from(viewedPages).filter((p) => p >= 1 && p <= validTotal);
  const validViewedCount = Math.min(validTotal, validViewedPages.length);
  const completionPercent = Math.min(100, Math.max(0, Math.round((validViewedCount / validTotal) * 100)));

  return (
    <div className="p-4 sm:p-5 border border-border bg-card/50 rounded-2xl space-y-3 sm:space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="space-y-0.5">
          <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
            <FileText className="size-4 sm:size-4.5 text-[#E53935]" /> Material de Leitura
          </h3>
          <p className="text-[11px] sm:text-xs text-muted-foreground">
            Leia todas as páginas e atinja o tempo necessário na última página para concluir.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 sm:gap-4 text-xs font-semibold text-muted-foreground bg-muted/30 sm:bg-transparent p-2 sm:p-0 rounded-xl">
          <span className="flex items-center gap-1 font-mono">
            <Clock className="size-3.5 sm:size-4 text-[#E53935]" /> {formatDuration(localSeconds)}
          </span>
          <span className="text-border hidden sm:inline">•</span>
          <span>
            Pág. {Math.min(currentPage, validTotal)} / {validTotal}
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between items-center text-xs font-bold">
          <span className="text-muted-foreground text-[11px] sm:text-xs">Progresso de leitura</span>
          <span className="text-foreground text-[11px] sm:text-xs">{completionPercent}% ({validViewedCount}/{validTotal} pág.)</span>
        </div>
        <Progress value={completionPercent} className="h-1.5 sm:h-2 bg-muted-foreground/10" />
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 5. MATERIAL PDF COMPLETION WIDGET (ISOLATED TIMER)
// ----------------------------------------------------
interface PdfCompletionWidgetProps {
  currentPage: number;
  totalPages: number;
  viewedPages: Set<number>;
  lastPageTimeRef: React.MutableRefObject<number>;
  secondsSpentRef: React.MutableRefObject<number>;
  minLastPageTime: number;
  handleComplete: () => void;
  status: any;
  isActive: boolean;
}

function PdfCompletionWidget({
  currentPage,
  totalPages,
  viewedPages,
  lastPageTimeRef,
  secondsSpentRef,
  minLastPageTime,
  handleComplete,
  status,
  isActive
}: PdfCompletionWidgetProps) {
  const [localLastPageTime, setLocalLastPageTime] = useState(lastPageTimeRef.current);

  // Sync state on page changes
  useEffect(() => {
    setLocalLastPageTime(lastPageTimeRef.current);
  }, [currentPage, lastPageTimeRef]);

  useEffect(() => {
    if (!isActive || currentPage !== totalPages) return;

    const interval = setInterval(() => {
      setLocalLastPageTime(lastPageTimeRef.current);
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive, currentPage, totalPages, lastPageTimeRef]);

  const validTotal = Math.max(1, totalPages);
  const validViewedPages = Array.from(viewedPages).filter((p) => p >= 1 && p <= validTotal);
  const validViewedCount = Math.min(validTotal, validViewedPages.length);
  const allPagesRead = validViewedCount >= validTotal;
  const timeOnLastPageSatisfied = localLastPageTime >= minLastPageTime;
  const isCompleted = status.isCompleted || (allPagesRead && timeOnLastPageSatisfied);

  return (
    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 sm:gap-6 p-4 sm:p-6 rounded-2xl bg-muted/40 border border-border">
      <div className="space-y-2 flex-1">
        <div className="flex gap-2.5">
          <CheckCircle2 className={`size-5 mt-0.5 shrink-0 ${isCompleted ? "text-success" : "text-muted-foreground/60"}`} />
          <div>
            <p className="text-sm font-bold">Requisitos de Conclusão</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isCompleted 
                ? "✓ Requisitos preenchidos. Você pode concluir o material agora." 
                : "Complete os passos indicados abaixo para habilitar a conclusão."}
            </p>
          </div>
        </div>

        {!isCompleted && (
          <ul className="text-xs space-y-1.5 pl-6 sm:pl-7 text-muted-foreground font-semibold">
            <li className={`flex items-center gap-1.5 ${allPagesRead ? "text-success" : "text-muted-foreground"}`}>
              <Check className={`size-3 shrink-0 ${allPagesRead ? "opacity-100" : "opacity-30"}`} />
              Ler todas as páginas do PDF (Lidas: {validViewedCount} de {validTotal})
            </li>
            <li className={`flex items-center gap-1.5 ${timeOnLastPageSatisfied ? "text-success" : "text-muted-foreground"}`}>
              <Check className={`size-3 shrink-0 ${timeOnLastPageSatisfied ? "opacity-100" : "opacity-30"}`} />
              Permanecer {minLastPageTime}s na página final ({localLastPageTime}s/{minLastPageTime}s)
            </li>
          </ul>
        )}
      </div>

      <div className="flex items-center justify-end w-full md:w-auto">
        <Button
          onClick={handleComplete}
          disabled={!isCompleted}
          className={`rounded-full font-bold px-6 sm:px-8 py-5 sm:py-6 text-xs sm:text-sm shrink-0 w-full md:w-auto shadow-lg ${isCompleted ? 'bg-success hover:bg-success/90 text-white shadow-success/15' : 'bg-muted-foreground/20 text-muted-foreground/60 cursor-not-allowed shadow-none'}`}
        >
          <Check className="size-4 sm:size-4.5 mr-2" /> Concluir material e aula
        </Button>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 5. MATERIAL PDF STEP COMPONENT
// ----------------------------------------------------
function PdfStep({
  lesson, moduleId, userId, onComplete, status
}: {
  lesson: any; moduleId: string; userId: string; onComplete: (seconds: number, payload: any) => Promise<void>; status: any
}) {
  const qc = useQueryClient();
  const getLessonPdfUrlFn = useServerFn(getLessonPdfUrl);
  
  // Signed URL states
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loadingPdfUrl, setLoadingPdfUrl] = useState(true);
  const [errorPdfUrl, setErrorPdfUrl] = useState<string | null>(null);

  // PDF states (render-critical)
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(lesson.pdf_pages || 1);
  const [viewedPages, setViewedPages] = useState<Set<number>>(new Set([1]));

  // Refs for tracking metrics without triggering component-wide re-renders
  const secondsSpentRef = useRef(0);
  const lastPageTimeRef = useRef(0);
  const currentPageRef = useRef(1);
  const viewedPagesRef = useRef<Set<number>>(new Set([1]));

  // Resume states
  const [resumePrompt, setResumePrompt] = useState<{ open: boolean; lastPage: number } | null>(null);
  const [resumeChecked, setResumeChecked] = useState(false);
  const [pdfProgressLoaded, setPdfProgressLoaded] = useState(false);

  // Visibility and inactivity states
  const [isActiveTab, setIsActiveTab] = useState(true);
  const [isIdle, setIsIdle] = useState(false);
  const lastActivityTimeRef = useRef<number>(Date.now());
  const saveProgressRef = useRef<any>(null);

  const minLastPageTime = lesson.pdf_last_page_min_seconds ?? 30;

  // Step progress query refetcher
  const { data: stepProgress, refetch: refetchStepProgress } = useQuery({
    queryKey: ["lesson-step-progress", userId, lesson.id],
    queryFn: () => fetchLessonStepProgress(userId, lesson.id),
    enabled: !!userId && !!lesson.id,
  });

  // Fetch signed URL on mount
  useEffect(() => {
    let active = true;
    const fetchUrl = async () => {
      setLoadingPdfUrl(true);
      setErrorPdfUrl(null);
      try {
        const res = await getLessonPdfUrlFn({ data: { lessonId: lesson.id } });
        if (active) {
          setPdfUrl(res.url);
        }
      } catch (err: any) {
        console.error("Error getting signed PDF URL:", err);
        if (active) {
          setErrorPdfUrl(err.message || "Não foi possível gerar um link de acesso seguro para o PDF.");
        }
      } finally {
        if (active) setLoadingPdfUrl(false);
      }
    };
    fetchUrl();
    return () => {
      active = false;
    };
  }, [lesson.id]);

  // Load progress details from database once stepProgress resolves
  useEffect(() => {
    if (stepProgress && !pdfProgressLoaded) {
      const pdfProgress = stepProgress.find((sp: any) => sp.step === "pdf");
      if (pdfProgress) {
        const payload = pdfProgress.payload || {};
        const savedTime = pdfProgress.seconds_spent || 0;
        const savedPages = new Set<number>(payload.completed_pages || [1]);
        const lastPage = payload.last_page_viewed || 1;
        const savedLastPageTime = payload.last_page_time_spent || 0;

        secondsSpentRef.current = savedTime;
        lastPageTimeRef.current = savedLastPageTime;
        currentPageRef.current = lastPage;
        viewedPagesRef.current = savedPages;

        setViewedPages(savedPages);
        setCurrentPage(lastPage);

        if (lastPage > 1 && lastPage <= totalPages) {
          setResumePrompt({ open: true, lastPage });
        } else {
          setResumeChecked(true);
        }
      } else {
        setResumeChecked(true);
      }
      setPdfProgressLoaded(true);
    }
  }, [stepProgress, pdfProgressLoaded, totalPages]);

  // Visibility listeners (Visibility API & Window Focus)
  useEffect(() => {
    const handleVisibility = () => {
      setIsActiveTab(document.visibilityState === "visible");
    };
    const handleFocus = () => setIsActiveTab(true);
    const handleBlur = () => setIsActiveTab(false);

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("blur", handleBlur);
    };
  }, []);

  // Activity detection listeners
  useEffect(() => {
    const handleActivity = () => {
      lastActivityTimeRef.current = Date.now();
      setIsIdle(false);
    };

    const events = ["mousemove", "keydown", "scroll", "click", "touchstart"];
    events.forEach((ev) => window.addEventListener(ev, handleActivity));

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, handleActivity));
    };
  }, []);

  // Idle check timer
  useEffect(() => {
    if (loadingPdfUrl || !pdfUrl || !isActiveTab || !resumeChecked) return;

    const interval = setInterval(() => {
      const timeSinceLastActivity = (Date.now() - lastActivityTimeRef.current) / 1000;
      if (timeSinceLastActivity > 60) {
        setIsIdle(true);
      }
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [loadingPdfUrl, pdfUrl, isActiveTab, resumeChecked]);

  // Secure save progress method (stable reference)
  const performSave = useCallback(async () => {
    if (!userId || !lesson.id || !moduleId) return;

    const targetTime = secondsSpentRef.current;
    const targetPages = Array.from(viewedPagesRef.current);
    const targetLastPageTime = lastPageTimeRef.current;
    const targetCurrentPage = currentPageRef.current;

    const payload = {
      last_page_viewed: targetCurrentPage,
      highest_page_reached: Math.max(targetCurrentPage, saveProgressRef.current?.highest_page_reached || 1),
      last_page_time_spent: targetLastPageTime,
      completed_pages: targetPages
    };

    const cacheKey = JSON.stringify({ targetTime, targetPages, targetLastPageTime, targetCurrentPage });
    if (saveProgressRef.current?.cacheKey === cacheKey) return;

    saveProgressRef.current = {
      highest_page_reached: payload.highest_page_reached,
      cacheKey
    };

    try {
      await upsertLessonStepProgress({
        userId,
        lessonId: lesson.id,
        moduleId,
        step: "pdf",
        secondsSpent: targetTime,
        pagesRead: targetPages.length,
        totalPages,
        payload
      });
      refetchStepProgress();
    } catch (err) {
      console.error("Failed to auto-save PDF progress:", err);
    }
  }, [userId, lesson.id, moduleId, totalPages, refetchStepProgress]);

  // Periodic Auto-save & save on unmount (stable, runs every 10 seconds)
  useEffect(() => {
    if (!resumeChecked || !pdfUrl) return;

    const interval = setInterval(() => {
      performSave();
    }, 10000);

    return () => {
      clearInterval(interval);
      performSave();
    };
  }, [resumeChecked, pdfUrl, performSave]);

  // Save on tab suspension
  useEffect(() => {
    if (!isActiveTab) {
      performSave();
    }
  }, [isActiveTab, performSave]);

  const handlePageChange = useCallback((newPage: number) => {
    setCurrentPage(newPage);
    currentPageRef.current = newPage;
    setViewedPages((prev) => {
      const next = new Set(prev);
      next.add(newPage);
      viewedPagesRef.current = next;
      
      // Save immediately on page change
      performSave();
      
      return next;
    });
  }, [performSave]);

  const handleLoadSuccess = useCallback((num: number) => {
    const validNum = Math.max(1, num);
    setTotalPages(validNum);

    // Expurgar páginas gravadas anteriormente que excedam o número de páginas do documento atual
    setViewedPages((prev) => {
      const filtered = new Set(Array.from(prev).filter((p) => p >= 1 && p <= validNum));
      if (filtered.size === 0) filtered.add(1);
      viewedPagesRef.current = filtered;
      return filtered;
    });

    setCurrentPage((prev) => {
      const clamped = Math.min(Math.max(1, prev), validNum);
      currentPageRef.current = clamped;
      return clamped;
    });
  }, []);

  const handleComplete = async () => {
    const finalPages = Array.from(viewedPagesRef.current);
    const finalPayload = {
      last_page_viewed: currentPageRef.current,
      highest_page_reached: Math.max(currentPageRef.current, saveProgressRef.current?.highest_page_reached || 1),
      last_page_time_spent: lastPageTimeRef.current,
      completed_pages: finalPages
    };
    
    await performSave();
    await onComplete(secondsSpentRef.current, finalPayload);
  };

  const isTimerActive = isActiveTab && !isIdle && resumeChecked;

  if (loadingPdfUrl) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-4">
        <Loader2 className="animate-spin size-8 text-primary" />
        <p className="text-sm font-semibold text-muted-foreground">Obtendo link de visualização seguro...</p>
      </div>
    );
  }

  if (errorPdfUrl || !pdfUrl) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] gap-4 p-8 border border-destructive/20 rounded-3xl bg-destructive/5 text-center">
        <AlertCircle className="size-10 text-destructive" />
        <div>
          <h4 className="font-extrabold text-destructive text-base">Não foi possível carregar este material.</h4>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {errorPdfUrl || "O link de visualização do documento está vazio ou inválido."}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => window.location.reload()} className="rounded-full">
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Resume Leitura banner */}
      {resumePrompt?.open && (
        <div className="p-4 border border-[#E53935]/20 bg-[#E53935]/5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in duration-200">
          <div className="flex gap-3">
            <Clock className="size-5 text-[#E53935] shrink-0 mt-0.5 animate-pulse" />
            <div className="space-y-0.5">
              <h4 className="font-bold text-sm text-foreground">Continuar de onde parou?</h4>
              <p className="text-xs text-muted-foreground">
                Detectamos que você leu anteriormente até a página {resumePrompt.lastPage} deste material.
              </p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button 
              size="sm" 
              className="rounded-full bg-[#E53935] hover:bg-[#E53935]/90 font-bold text-xs px-4"
              onClick={() => {
                handlePageChange(resumePrompt.lastPage);
                setResumeChecked(true);
                setResumePrompt(null);
              }}
            >
              Continuar da pág. {resumePrompt.lastPage}
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              className="rounded-full font-semibold text-xs px-4"
              onClick={() => {
                setResumeChecked(true);
                setResumePrompt(null);
              }}
            >
              Começar do início
            </Button>
          </div>
        </div>
      )}

      {/* Progress & Stat Header - Render isolated */}
      <PdfStatsHeader
        currentPage={currentPage}
        totalPages={totalPages}
        viewedPages={viewedPages}
        secondsSpentRef={secondsSpentRef}
        lastPageTimeRef={lastPageTimeRef}
        isActive={isTimerActive}
      />

      {/* Custom Premium PDF Viewer */}
      <div className="relative">
        <PdfViewer
          url={pdfUrl}
          currentPage={currentPage}
          onPageChange={handlePageChange}
          allowDownload={lesson.pdf_download_allowed !== false}
          downloadFileName={lesson.materials?.pdf_file_name || "material_aula.pdf"}
          onLoadSuccess={handleLoadSuccess}
        />
        
        {isIdle && (
          <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex items-center justify-center text-center p-6 animate-in fade-in duration-200">
            <div className="space-y-4 max-w-sm">
              <Clock className="size-12 text-[#E53935] mx-auto animate-bounce" />
              <h4 className="font-extrabold text-white text-lg">Leitura pausada por inatividade</h4>
              <p className="text-sm text-white/70">
                Detectamos inatividade. Interaja com a tela (mova o mouse, clique ou role) para retomar o cronômetro.
              </p>
              <Button onClick={() => { lastActivityTimeRef.current = Date.now(); setIsIdle(false); }} className="rounded-full bg-[#E53935] hover:bg-[#E53935]/90 font-bold px-6">
                Retomar Leitura
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Completion requirements and button - Render isolated */}
      <PdfCompletionWidget
        currentPage={currentPage}
        totalPages={totalPages}
        viewedPages={viewedPages}
        lastPageTimeRef={lastPageTimeRef}
        secondsSpentRef={secondsSpentRef}
        minLastPageTime={minLastPageTime}
        handleComplete={handleComplete}
        status={status}
        isActive={isTimerActive}
      />
    </div>
  );
}

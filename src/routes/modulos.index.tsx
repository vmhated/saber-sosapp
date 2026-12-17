import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, type ReactNode } from "react";
import { Check, ChevronRight, Lock } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { LessonList } from "@/components/lesson/LessonList";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useLearningPath, useProgress, useRole, type ModuleState } from "@/hooks/use-platform";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/modulos/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Módulos de primeiros socorros e simulados | S.O.S Saber" },
      {
        name: "description",
        content:
          "Trilha completa de primeiros socorros: conceitos iniciais, suporte básico de vida, emergências clínicas e trauma.",
      },
      { property: "og:title", content: "Módulos — S.O.S Saber" },
      {
        property: "og:description",
        content: "Trilha progressiva de primeiros socorros com aulas e simulados.",
      },
      { property: "og:url", content: "https://saber-sosapp.lovable.app/modulos" },
      { property: "og:site_name", content: "S.O.S Saber" },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:image", content: "https://saber-sosapp.lovable.app/images/sos-saber-share.png?v=2" },
      { property: "og:image:secure_url", content: "https://saber-sosapp.lovable.app/images/sos-saber-share.png?v=2" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Logomarca S.O.S Saber — Primeiros socorros na prática" },
      { name: "twitter:image", content: "https://saber-sosapp.lovable.app/images/sos-saber-share.png?v=2" },
      { name: "twitter:image:alt", content: "Logomarca S.O.S Saber — Primeiros socorros na prática" },
      { property: "og:type", content: "website" },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Módulos de primeiros socorros | S.O.S Saber" },
      { name: "twitter:description", content: "Trilha progressiva de primeiros socorros com vídeos, atividades e simulados por módulo." },
    ],
    links: [{ rel: "canonical", href: "https://saber-sosapp.lovable.app/modulos" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        url: "https://saber-sosapp.lovable.app/modulos",
        name: "Módulos de primeiros socorros — S.O.S Saber",
        inLanguage: "pt-BR",
        isPartOf: { "@id": "https://saber-sosapp.lovable.app/#website" },
        about: { "@type": "Thing", name: "Aprendizado de primeiros socorros" },
      }),
    }],
  }),
  component: ModulesPage,
});

function ModulesPage() {
  const { states, isLoading } = useLearningPath();
  const { data: progress } = useProgress();
  const { isStaff } = useRole();
  const completedIds = useMemo(
    () => new Set((progress ?? []).filter((p) => p.completed_at).map((p) => p.lesson_id)),
    [progress],
  );

  if (isLoading) {
    return (
      <AppShell>
        <PageSkeleton variant="trail" label="Carregando módulos" />
      </AppShell>
    );
  }

  // The stop the student is at: the first open module with something left to do.
  const currentIndex = states.findIndex((s) => s.unlocked && !isDone(s));

  return (
    <AppShell>
      <div className="stack-page">
        <PageHeader
          title="Módulos"
          description="Avance na trilha concluindo as aulas e atingindo 85% no simulado de cada módulo."
        />

        {states.length === 0 ? (
          <p className="text-muted-foreground">Nenhum módulo publicado ainda.</p>
        ) : (
          <ol>
            {states.map((state, index) => (
              <TrailStop
                key={state.module.id}
                state={state}
                number={index + 1}
                isLast={index === states.length - 1}
                isCurrent={index === currentIndex}
                locked={!state.unlocked && !isStaff}
              >
                {index === currentIndex ? (
                  <CurrentModule state={state} number={index + 1} completedIds={completedIds} />
                ) : (
                  <CompactModule
                    state={state}
                    number={index + 1}
                    locked={!state.unlocked && !isStaff}
                    previousTitle={states[index - 1]?.module.title}
                  />
                )}
              </TrailStop>
            ))}
          </ol>
        )}
      </div>
    </AppShell>
  );
}

function isDone({ passed, completedCount, lessons }: ModuleState) {
  return passed && completedCount >= lessons.length;
}

/** One stop of the trail: the numbered mark, the line to the next stop and the module itself. */
function TrailStop({
  state,
  number,
  isLast,
  isCurrent,
  locked,
  children,
}: {
  state: ModuleState;
  number: number;
  isLast: boolean;
  isCurrent: boolean;
  locked: boolean;
  children: ReactNode;
}) {
  const done = isDone(state);
  return (
    <li
      className={cn("relative pl-12 sm:pl-16", !isLast && "pb-4 sm:pb-5")}
      aria-current={isCurrent ? "step" : undefined}
    >
      {!isLast && (
        <span
          aria-hidden
          className={cn(
            "absolute -bottom-3 left-[17px] top-5 w-0.5 sm:-bottom-4 sm:left-[21px]",
            done ? "bg-success" : "bg-border",
          )}
        />
      )}
      <span
        aria-hidden
        className={cn(
          "absolute left-0 top-3 grid size-9 place-items-center rounded-full text-sm font-bold tabular-nums ring-4 ring-background sm:top-4 sm:size-11 sm:text-base",
          done
            ? "bg-success text-white"
            : isCurrent
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-card text-muted-foreground",
        )}
      >
        {done ? (
          <Check className="size-4 sm:size-5" strokeWidth={3} />
        ) : locked ? (
          <Lock className="size-4" />
        ) : (
          number
        )}
      </span>
      {children}
    </li>
  );
}

/** The module being studied, open with its lessons. */
function CurrentModule({
  state,
  number,
  completedIds,
}: {
  state: ModuleState;
  number: number;
  completedIds: ReadonlySet<string>;
}) {
  const { module, lessons, completedCount, percent, nextLesson } = state;
  return (
    <section className="soft-card card-pad grid gap-6 max-sm:border-0 max-sm:bg-transparent max-sm:p-0 max-sm:pt-3 max-sm:shadow-none lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10">
      <div className="flex flex-col items-start">
        <h2 className="text-balance text-[length:var(--text-fluid-2xl)] font-extrabold leading-tight">
          <span className="sr-only">Módulo {number}: </span>
          {module.title}
        </h2>
        {module.summary && (
          <p className="mt-2 text-pretty leading-relaxed text-muted-foreground">{module.summary}</p>
        )}

        <div className="mt-5 w-full">
          <p className="text-sm font-semibold tabular-nums">
            {completedCount} de {lessons.length} aulas concluídas
          </p>
          <Progress
            value={percent}
            className="mt-2 h-2"
            aria-label={`Progresso em ${module.title}`}
          />
        </div>

        <div className="mt-5 flex w-full flex-col gap-1 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
          <Button asChild>
            {nextLesson ? (
              <Link
                to="/modulos/$slug/aula/$lessonSlug"
                params={{ slug: module.slug, lessonSlug: nextLesson.slug }}
              >
                {completedCount > 0 ? "Continuar aula" : "Começar aula"}
              </Link>
            ) : (
              <Link to="/modulos/$slug/simulado" params={{ slug: module.slug }}>
                Fazer simulado
              </Link>
            )}
          </Button>
          <Button asChild variant="ghost">
            <Link to="/modulos/$slug" params={{ slug: module.slug }}>
              Ver módulo
            </Link>
          </Button>
        </div>
      </div>

      <div className="max-sm:-mx-2">
        <LessonList moduleSlug={module.slug} lessons={lessons} completedIds={completedIds} />
      </div>
    </section>
  );
}

function CompactModule({
  state,
  number,
  locked,
  previousTitle,
}: {
  state: ModuleState;
  number: number;
  locked: boolean;
  previousTitle?: string;
}) {
  const { module, lessons, completedCount, passed, bestScore } = state;
  const text = (
    <span className="min-w-0 flex-1">
      <h2 className={cn("text-lg font-bold leading-snug", locked && "text-muted-foreground")}>
        <span className="sr-only">Módulo {number}: </span>
        {module.title}
      </h2>
      {module.summary && (
        <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{module.summary}</p>
      )}
      <p className="mt-1 text-sm tabular-nums text-muted-foreground">
        {locked
          ? previousTitle
            ? `${lessons.length} aulas, liberadas ao concluir ${previousTitle}.`
            : "Ainda não disponível."
          : passed
            ? `Aprovado no simulado com ${bestScore}%.`
            : `${completedCount} de ${lessons.length} aulas concluídas.`}
      </p>
    </span>
  );

  if (locked) return <div className="py-3 sm:px-7 sm:py-4">{text}</div>;

  return (
    <Link
      to="/modulos/$slug"
      params={{ slug: module.slug }}
      className="-mx-2 flex items-center gap-4 rounded-2xl px-2 py-3 outline-none transition-colors hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-primary/40 sm:mx-0 sm:px-7 sm:py-4"
    >
      {text}
      <span className="inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold text-primary">
        {isDone(state) ? "Rever" : "Abrir"}
        <ChevronRight className="size-4" aria-hidden />
      </span>
    </Link>
  );
}

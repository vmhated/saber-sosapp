import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/AppShell";
import { useLearningPath } from "@/hooks/use-platform";

export const Route = createFileRoute("/modulos/$slug/")({
  head: () => ({
    meta: [
      { title: "Módulo — S.O.S Saber" },
      { name: "description", content: "Aulas, materiais e simulado final do módulo de primeiros socorros." },
      { property: "og:title", content: "Módulo — S.O.S Saber" },
      { property: "og:description", content: "Aulas e simulado final deste módulo." },
    ],
  }),
  component: ModulePage,
});

function ModulePage() {
  const { slug } = Route.useParams();
  const { states } = useLearningPath();
  const state = states.find((s) => s.module.slug === slug);

  return (
    <AppShell>
      <PageHeader title={state?.module.title ?? "Módulo"} description={state?.module.summary ?? ""} />
      <ol className="mt-8 space-y-3">
        {(state?.lessons ?? []).map((lesson, i) => (
          <li key={lesson.id}>
            <Link
              to="/modulos/$slug/aula/$lessonSlug"
              params={{ slug, lessonSlug: lesson.slug }}
              className="soft-card lift-on-hover flex items-center gap-4 border border-border p-4"
            >
              <span className="grid size-9 place-items-center rounded-lg bg-muted text-sm font-bold">{i + 1}</span>
              <span className="flex-1 font-semibold">{lesson.title}</span>
            </Link>
          </li>
        ))}
      </ol>
      <Link
        to="/modulos/$slug/simulado"
        params={{ slug }}
        className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
      >
        Fazer simulado final
      </Link>
    </AppShell>
  );
}

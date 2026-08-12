import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Progress } from "@/components/ui/progress";
import { useLearningPath } from "@/hooks/use-platform";

export const Route = createFileRoute("/modulos/")({
  head: () => ({
    meta: [
      { title: "Módulos — S.O.S Saber" },
      { name: "description", content: "Trilha completa de primeiros socorros: conceitos iniciais, suporte básico de vida, emergências clínicas e trauma." },
      { property: "og:title", content: "Módulos — S.O.S Saber" },
      { property: "og:description", content: "Trilha progressiva de primeiros socorros com aulas e simulados." },
    ],
  }),
  component: ModulesPage,
});

function ModulesPage() {
  const { states } = useLearningPath();
  return (
    <AppShell>
      <PageHeader title="Módulos" description="Avance na trilha concluindo as aulas e atingindo 85% no simulado de cada módulo." />
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {states.map((s, i) => (
          <Link
            key={s.module.id}
            to="/modulos/$slug"
            params={{ slug: s.module.slug }}
            className="soft-card lift-on-hover border border-border p-5"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-accent text-sm font-extrabold text-accent-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
              {!s.unlocked && <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">🔒 Bloqueado</span>}
              {s.passed && <span className="rounded-full border border-success/25 bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">✓ Concluído</span>}
            </div>
            <h2 className="mt-4 text-lg font-extrabold">{s.module.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{s.module.summary}</p>
            <Progress value={s.percent} className="mt-4 h-1.5" />
            <p className="mt-2 text-xs text-muted-foreground">{s.completedCount}/{s.lessons.length} aulas · {s.percent}%</p>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}

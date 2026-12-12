import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronRight, Lock, Phone } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { Progress } from "@/components/ui/progress";
import { useLearningPath, useRole } from "@/hooks/use-platform";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/modulos/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Módulos — S.O.S Saber" },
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
    ],
    links: [{ rel: "canonical", href: "https://saber-sosapp.lovable.app/modulos" }],
  }),
  component: ModulesPage,
});

function ModulesPage() {
  const { states, isLoading } = useLearningPath();
  const { isStaff } = useRole();

  if (isLoading) {
    return (
      <AppShell>
        <PageSkeleton label="Carregando módulos" />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="stack-page">
        <PageHeader
          title="Módulos"
          description="Avance na trilha concluindo as aulas e atingindo 85% no simulado de cada módulo."
        />

        <Link
          to="/consulta"
          className="group flex items-center gap-4 rounded-2xl border border-primary/20 bg-primary/5 p-4 outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-primary/40 sm:p-5"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Phone className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">Central de emergência</span>
            <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">
              Telefones oficiais e unidades de atendimento 24h.
            </span>
          </span>
          <ChevronRight
            className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </Link>

        <ol className="grid gap-3 sm:gap-4 md:grid-cols-2">
          {states.map((s, i) => {
            const locked = !s.unlocked && !isStaff;
            const previous = states[i - 1];
            const started = s.percent > 0;

            const heading = (
              <div className="flex items-start gap-4">
                <span
                  className={cn(
                    "grid size-11 shrink-0 place-items-center rounded-xl text-base font-bold tabular-nums",
                    locked
                      ? "bg-muted text-muted-foreground"
                      : s.passed
                        ? "bg-success/10 text-success"
                        : "bg-primary/10 text-primary",
                  )}
                >
                  {locked ? (
                    <Lock className="size-[18px]" aria-hidden />
                  ) : s.passed ? (
                    <Check className="size-5" strokeWidth={3} aria-hidden />
                  ) : (
                    i + 1
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <h2
                    className={cn(
                      "text-lg font-bold leading-snug",
                      locked && "text-muted-foreground",
                    )}
                  >
                    <span className="sr-only">Módulo {i + 1}: </span>
                    {s.module.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {s.module.summary}
                  </p>
                </div>
              </div>
            );

            if (locked) {
              return (
                <li
                  key={s.module.id}
                  className="card-pad flex flex-col justify-between gap-3 rounded-2xl border border-dashed border-border"
                >
                  {heading}
                  <p className="text-sm text-muted-foreground sm:pl-[60px]">
                    {previous
                      ? `Liberado ao concluir ${previous.module.title}.`
                      : "Ainda não disponível."}
                  </p>
                </li>
              );
            }

            return (
              <li key={s.module.id} className="min-w-0">
                <Link
                  to="/modulos/$slug"
                  params={{ slug: s.module.slug }}
                  className="premium-card lift-on-hover card-pad flex h-full flex-col justify-between gap-5 outline-none hover:border-primary/30 focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {heading}
                  <div>
                    <Progress
                      value={s.percent}
                      className="h-1.5"
                      aria-label={`Progresso em ${s.module.title}`}
                    />
                    <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                      <span className="tabular-nums text-muted-foreground">
                        {s.completedCount} de {s.lessons.length} aulas
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-semibold text-primary">
                        {s.passed ? "Rever" : started ? "Continuar" : "Começar"}
                        <ChevronRight className="size-4" aria-hidden />
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </AppShell>
  );
}

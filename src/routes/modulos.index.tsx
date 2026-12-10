import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, Lock, ArrowRight } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Progress } from "@/components/ui/progress";
import { useLearningPath, useRole } from "@/hooks/use-platform";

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
  const { states } = useLearningPath();
  const { isStaff } = useRole();

  return (
    <AppShell>
      <PageHeader
        title="Módulos"
        description="Avance na trilha concluindo as aulas e atingindo 85% no simulado de cada módulo."
      />
      <div className="mt-12 grid gap-6 sm:grid-cols-2">
        <Link
          to="/consulta"
          className="premium-card lift-on-hover border border-primary/20 bg-primary/5 p-8 flex flex-col justify-center gap-4 group sm:col-span-2 overflow-hidden relative"
        >
          <div className="absolute top-0 right-0 p-8 opacity-10 transition-transform group-hover:scale-110 duration-700">
            <AlertCircle className="size-48" strokeWidth={0.5} />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-4">
              <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lift">
                <AlertCircle className="size-6" />
              </span>
              <span className="rounded-full bg-primary/10 border border-primary/20 px-4 py-1 text-[10px] font-black text-primary uppercase tracking-[0.2em] animate-pulse">
                Prioridade de Acesso
              </span>
            </div>
            <div className="mt-6">
              <h2 className="text-2xl font-black text-primary uppercase tracking-tighter group-hover:underline underline-offset-8 transition-all">
                Central de Emergência
              </h2>
              <p className="mt-2 text-base text-muted-foreground font-medium max-w-xl">
                Números oficiais de urgência geolocalizados e mapa de unidades de atendimento
                imediato.
              </p>
            </div>
          </div>
        </Link>

        {states.map((s, i) => {
          const locked = !s.unlocked && !isStaff;
          const cardContent = (
            <>
              <div className="flex items-center justify-between">
                <span className="grid size-12 place-items-center rounded-2xl bg-accent text-sm font-black text-accent-foreground shadow-soft">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {locked ? (
                  <span className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                    <Lock className="size-3" /> Bloqueado
                  </span>
                ) : s.passed ? (
                  <span className="rounded-full border border-success/25 bg-success/10 px-3 py-1 text-[10px] font-bold text-success uppercase tracking-widest">
                    ✓ Concluído
                  </span>
                ) : s.percent > 0 ? (
                  <span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[10px] font-bold text-primary uppercase tracking-widest">
                    Em Progresso
                  </span>
                ) : null}
              </div>
              <h2 className="mt-8 text-xl font-black uppercase tracking-tighter">
                {s.module.title}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground font-medium line-clamp-2">
                {s.module.summary}
              </p>

              <div className="mt-8 space-y-3">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                  <span>Progresso da Trilha</span>
                  <span>{s.percent}%</span>
                </div>
                <Progress value={s.percent} className="h-1.5 bg-muted/30" />
              </div>

              <div className="mt-6 flex items-center justify-between">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                  {locked
                    ? "Requer Módulo Anterior"
                    : `${s.completedCount}/${s.lessons.length} Aulas Técnicas`}
                </p>
                {!locked && (
                  <ArrowRight className="size-4 text-primary opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                )}
              </div>
            </>
          );

          if (locked) {
            return (
              <div
                key={s.module.id}
                className="premium-card p-8 opacity-60 grayscale cursor-not-allowed select-none bg-surface/50"
                title="Complete o módulo anterior para desbloquear"
              >
                {cardContent}
              </div>
            );
          }

          return (
            <Link
              key={s.module.id}
              to="/modulos/$slug"
              params={{ slug: s.module.slug }}
              className="premium-card lift-on-hover p-8 group border-transparent hover:border-primary/20"
            >
              {cardContent}
            </Link>
          );
        })}
      </div>
    </AppShell>
  );
}

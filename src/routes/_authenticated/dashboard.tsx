import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, Award, BookOpen, ChevronRight, LifeBuoy, Lightbulb, PlayCircle, Search, TrendingUp } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useLearningPath, useProfile, useTips } from "@/hooks/use-platform";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/AppShell";
import { formatDuration, pickTipOfTheDay } from "@/lib/platform";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — S.O.S Saber" },
      { name: "description", content: "Continue seus estudos em primeiros socorros: módulos, progresso, consulta rápida e dica do dia." },
      { property: "og:title", content: "Dashboard — S.O.S Saber" },
      { property: "og:description", content: "Seu centro de aprendizado em primeiros socorros." },
    ],
  }),
  component: Dashboard,
});

const SHORTCUTS = [
  { to: "/modulos", label: "Módulos", desc: "Sua trilha completa", icon: BookOpen },
  { to: "/consulta", label: "Unidades & Emergência", desc: "Hospitais e Telefones SOS", icon: AlertCircle, priority: true },
  { to: "/consulta", label: "Consulta Rápida", desc: "Resumos de primeiros socorros", icon: LifeBuoy },
  { to: "/progresso", label: "Meu Progresso", desc: "Estatísticas pessoais", icon: TrendingUp },
] as const;

function Dashboard() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { states, current, totalSeconds, overallPercent, isLoading } = useLearningPath();
  const { data: tips } = useTips();
  const tip = pickTipOfTheDay(tips ?? []);

  const firstName = (profile?.full_name ?? user?.email ?? "").split(" ")[0].split("@")[0];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={<p className="text-sm font-medium text-muted-foreground">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p>}
        title={`Olá, ${firstName || "aluno"} 👋`}
        description="Cada minuto de estudo aumenta sua chance de agir com segurança. Vamos continuar?"
      />

      {/* Continue de onde parou — destaque principal */}
      {isLoading ? (
        <Skeleton className="h-56 w-full rounded-3xl" />
      ) : current ? (
        <section className="overflow-hidden rounded-3xl bg-primary text-primary-foreground shadow-[var(--shadow-lift)]">
          <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div className="min-w-0 space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.14em] opacity-80">Continue de onde parou</p>
              
              {current.nextLesson ? (
                <>
                  <p className="text-xs font-semibold opacity-75">
                    Módulo {String(states.findIndex((s) => s.module.id === current.module.id) + 1).padStart(2, "0")} • Aula {String(current.lessons.findIndex((l) => l.id === current.nextLesson?.id) + 1).padStart(2, "0")}
                  </p>
                  <h2 className="text-2xl font-extrabold leading-tight sm:text-3xl">
                    {current.nextLesson.title}
                  </h2>
                </>
              ) : (
                <>
                  <p className="text-xs font-semibold opacity-75">
                    Módulo {String(states.findIndex((s) => s.module.id === current.module.id) + 1).padStart(2, "0")}
                  </p>
                  <h2 className="text-2xl font-extrabold leading-tight sm:text-3xl">
                    {current.module.title}
                  </h2>
                </>
              )}

              <p className="text-xs opacity-90">
                {current.nextLesson
                  ? "Estude a próxima aula para continuar progredindo."
                  : current.passed
                    ? "Módulo concluído. Escolha o próximo da trilha."
                    : "Todas as aulas concluídas — faça o simulado final."}
              </p>

              <div className="mt-5 pt-2 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" variant="secondary" className="h-12 rounded-full px-6 text-sm font-bold text-primary">
                  {current.nextLesson ? (
                    <Link to="/modulos/$slug/aula/$lessonSlug" params={{ slug: current.module.slug, lessonSlug: current.nextLesson.slug }}>
                      <PlayCircle className="mr-2 size-5" /> Continuar
                    </Link>
                  ) : (
                    <Link to="/modulos/$slug/simulado" params={{ slug: current.module.slug }}>
                      <PlayCircle className="mr-2 size-5" /> Continuar simulado
                    </Link>
                  )}
                </Button>
                <Link to="/modulos/$slug" params={{ slug: current.module.slug }} className="text-sm font-semibold underline underline-offset-4 opacity-90 hover:opacity-100">
                  Ver módulo
                </Link>
              </div>
            </div>
            <div className="rounded-2xl bg-primary-foreground/12 p-5 backdrop-blur-sm">
              <div className="flex items-end justify-between">
                <span className="text-sm font-medium opacity-90">Progresso do módulo</span>
                <span className="text-3xl font-extrabold">{current.percent}%</span>
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-primary-foreground/25">
                <div className="h-full rounded-full bg-primary-foreground transition-all" style={{ width: `${current.percent}%` }} />
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                <div><dt className="opacity-80">Aulas concluídas</dt><dd className="text-lg font-bold">{current.completedCount}/{current.lessons.length}</dd></div>
                <div><dt className="opacity-80">Tempo de estudo</dt><dd className="text-lg font-bold">{formatDuration(totalSeconds)}</dd></div>
              </dl>
            </div>
          </div>
        </section>
      ) : null}

      {/* Acessos principais */}
      <section>
        <h2 className="sr-only">Acessos principais</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SHORTCUTS.map((s) => (
            <Link
              key={s.label}
              to={s.to}
              className={cn(
                "soft-card lift-on-hover border p-5 focus-visible:ring-2 focus-visible:ring-ring",
                "priority" in s && s.priority ? "border-primary/30 bg-primary/5 shadow-sm" : "border-border"
              )}
            >
              <s.icon className={cn("size-6", "priority" in s && s.priority ? "text-primary" : "text-primary")} />
              <p className={cn("mt-4 text-base font-bold", "priority" in s && s.priority && "text-primary")}>{s.label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{s.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Módulos */}
        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold tracking-tight">Seus módulos</h2>
            <Link to="/modulos" className="flex items-center text-sm font-semibold text-primary">
              Ver todos <ChevronRight className="size-4" />
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {states.slice(0, 4).map((s, i) => (
              <Link
                key={s.module.id}
                to="/modulos/$slug"
                params={{ slug: s.module.slug }}
                className="soft-card lift-on-hover flex items-center gap-4 border border-border p-4"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-sm font-extrabold text-accent-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-semibold">{s.module.title}</p>
                    {!s.unlocked && <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">🔒 Bloqueado</span>}
                    {s.passed && <span className="rounded-full border border-success/25 bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">✓ Concluído</span>}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{s.module.summary}</p>
                  <Progress value={s.percent} className="mt-2.5 h-1.5" />
                </div>
                <span className="shrink-0 text-sm font-bold text-muted-foreground">{s.percent}%</span>
              </Link>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          {/* Dica do dia */}
          <section className="rounded-3xl border border-primary/20 bg-accent p-6">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent-foreground">
              <Lightbulb className="size-4" /> Dica do dia
            </p>
            {tip ? (
              <>
                <h3 className="mt-3 text-lg font-extrabold text-foreground">{tip.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-foreground/80">{tip.body}</p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nenhuma dica ativa no momento.</p>
            )}
          </section>

          {/* Busca */}
          <section className="soft-card border border-border p-6">
            <h3 className="text-base font-extrabold">Procurando algo específico?</h3>
            <p className="mt-1 text-sm text-muted-foreground">Busque em módulos, aulas, vídeos, PDFs e consulta rápida.</p>
            <Button asChild variant="outline" className="mt-4 w-full justify-start rounded-full text-muted-foreground">
              <Link to="/busca" search={{ q: "" }}><Search className="mr-2 size-4" /> O que você quer aprender ou consultar?</Link>
            </Button>
          </section>

          <section className="soft-card border border-border p-6">
            <h3 className="text-base font-extrabold">Visão geral</h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between"><dt className="text-muted-foreground">Progresso geral</dt><dd className="font-bold">{overallPercent}%</dd></div>
              <div className="flex items-center justify-between"><dt className="text-muted-foreground">Tempo de estudo</dt><dd className="font-bold">{formatDuration(totalSeconds)}</dd></div>
              <div className="flex items-center justify-between"><dt className="text-muted-foreground">Módulos concluídos</dt><dd className="font-bold">{states.filter((s) => s.passed).length}/{states.length}</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Award, BookOpen, LifeBuoy, Search, ShieldCheck, TrendingUp } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Logo } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { useModules } from "@/hooks/use-platform";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "S.O.S Saber — Aprenda primeiros socorros de verdade" },
      { name: "description", content: "Plataforma educacional de primeiros socorros: módulos progressivos, simulados, consulta rápida de emergências e certificados." },
      { property: "og:title", content: "S.O.S Saber — Aprenda primeiros socorros de verdade" },
      { property: "og:description", content: "Módulos progressivos, simulados, consulta rápida de emergências e certificados." },
      { name: "twitter:title", content: "S.O.S Saber" },
      { name: "twitter:description", content: "Aprenda primeiros socorros com módulos, simulados e consulta rápida." },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: BookOpen, title: "Módulos progressivos", text: "Trilha linear com aulas em texto, vídeo e PDF. Avance ao atingir 85% no simulado." },
  { icon: LifeBuoy, title: "Consulta rápida", text: "Resumos objetivos por categoria e nível de emergência, disponíveis a qualquer momento." },
  { icon: TrendingUp, title: "Progresso real", text: "Tempo de estudo, aulas concluídas, tentativas e aproveitamento em um só lugar." },
  { icon: Award, title: "Certificados", text: "Certificado por módulo e um certificado geral ao concluir toda a formação." },
];

function Landing() {
  const { user } = useAuth();
  const { data: modules } = useModules();

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link to="/consulta">Consulta rápida</Link></Button>
          <Button asChild variant="outline" size="sm" className="border-primary/20 text-primary hover:bg-primary/5 hidden sm:inline-flex"><Link to="/consulta">🚨 Emergência</Link></Button>
          {user ? (
            <Button asChild size="sm" className="rounded-full"><Link to="/dashboard">Ir para o Dashboard</Link></Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm"><Link to="/auth" search={{ mode: "login" }}>Entrar</Link></Button>
              <Button asChild size="sm" className="rounded-full"><Link to="/auth" search={{ mode: "signup" }}>Criar conta</Link></Button>
            </>
          )}
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-14">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              <ShieldCheck className="size-3.5" /> Conteúdo educativo, claro e direto
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              Saber o que fazer nos <span className="text-primary">primeiros minutos</span> muda tudo.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              O S.O.S Saber ensina primeiros socorros para o público geral com módulos progressivos, simulados
              contextualizados e uma <Link to="/consulta" className="text-primary font-bold underline underline-offset-4 decoration-primary/30">Central de Emergência</Link> para momentos críticos.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 rounded-full px-7 text-base font-semibold">
                <Link to={user ? "/dashboard" : "/auth"} search={user ? undefined : { mode: "signup" }}>
                  Começar a aprender <ArrowRight className="ml-1.5 size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 rounded-full px-7 text-base">
                <Link to="/modulos">Explorar módulos</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Explore livremente. Crie uma conta apenas quando quiser salvar seu progresso.
            </p>
          </div>

          <div className="soft-card border border-border p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Trilha de formação</p>
            <ul className="mt-4 space-y-3">
              {(modules ?? []).map((m, i) => (
                <li key={m.id} className="flex items-center gap-3 rounded-xl border border-border/70 p-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-sm font-bold text-accent-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{m.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{m.summary}</p>
                  </div>
                </li>
              ))}
              {!modules?.length && <li className="text-sm text-muted-foreground">Carregando módulos…</li>}
            </ul>
            <Link to="/busca" search={{ q: "" }} className="mt-5 flex items-center gap-2 rounded-xl bg-muted px-3.5 py-3 text-sm text-muted-foreground">
              <Search className="size-4" /> O que você quer aprender ou consultar?
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-surface py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Uma plataforma completa de aprendizado</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="soft-card border border-border p-5">
                <f.icon className="size-6 text-primary" />
                <h3 className="mt-4 text-base font-bold">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="soft-card flex flex-col items-start gap-5 border border-border p-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-extrabold sm:text-2xl">Pronto para dar o primeiro passo?</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">Comece pelo módulo Conceitos Iniciais — leva cerca de 45 minutos.</p>
          </div>
          <Button asChild size="lg" className="rounded-full px-7"><Link to="/modulos">Ver módulos</Link></Button>
        </div>
      </section>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} S.O.S Saber — conteúdo educativo, não substitui treinamento presencial certificado.</p>
          <p>Emergências no Brasil: SAMU 192 · Bombeiros 193</p>
        </div>
      </footer>
    </div>
  );
}

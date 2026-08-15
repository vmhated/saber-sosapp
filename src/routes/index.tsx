import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Award, BookOpen, LifeBuoy, Search, ShieldCheck, TrendingUp, Phone, MapPin, CheckCircle2, Heart, Activity, Cross, Plus } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Logo } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { useModules } from "@/hooks/use-platform";
import { ParallaxScrolling, ParallaxLayer } from "@/components/ui/parallax-scrolling";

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

function Landing() {
  const { user } = useAuth();
  const { data: modules } = useModules();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link to="/consulta">Consulta rápida</Link></Button>
            <Button asChild variant="outline" size="sm" className="border-primary/20 text-primary hover:bg-primary/5 rounded-full"><Link to="/consulta">🚨 Emergência</Link></Button>
            {user ? (
              <Button asChild size="sm" className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90"><Link to="/dashboard">Dashboard</Link></Button>
            ) : (
              <Button asChild size="sm" className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90"><Link to="/auth" search={{ mode: "signup" }}>Entrar / Criar conta</Link></Button>
            )}
          </nav>
        </div>
      </header>

      {/* Hero with Parallax */}
      <ParallaxScrolling>
        <section className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-32 overflow-visible min-h-[85vh] flex items-center">
          
          {/* Layer 1: Background Elements (Very slow) */}
          <ParallaxLayer layer={1} className="z-0 opacity-20">
            <div className="absolute -left-20 top-20 text-primary/10">
              <Heart className="size-64 rotate-12" />
            </div>
            <div className="absolute -right-20 bottom-20 text-primary/10">
              <Plus className="size-48 -rotate-12" />
            </div>
          </ParallaxLayer>

          {/* Layer 2: Environmental Elements (Moderate) */}
          <ParallaxLayer layer={2} className="z-0 opacity-30">
            <div className="absolute right-[10%] top-[15%] text-primary/20">
              <Activity className="size-32" />
            </div>
            <div className="absolute left-[5%] bottom-[15%] text-primary/20">
              <Plus className="size-24" />
            </div>
          </ParallaxLayer>

          {/* Layer 3: First Aid Elements (Intermediate) */}
          <ParallaxLayer layer={3} className="z-0 opacity-40">
            <div className="absolute right-[25%] bottom-[10%] text-primary/40">
              <div className="rounded-2xl border-2 border-primary/20 p-6 backdrop-blur-sm">
                <ShieldCheck className="size-12" />
              </div>
            </div>
          </ParallaxLayer>

          {/* Main Content Grid */}
          <div className="relative z-20 grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center w-full">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary">
                <ShieldCheck className="size-4" /> APRENDA. PREVINA. AJA.
              </span>
              <h1 className="mt-8 text-5xl font-extrabold leading-[1.1] tracking-tighter text-foreground sm:text-7xl">
                Conhecimento que pode fazer a <span className="text-primary">diferença</span> quando mais importa.
              </h1>
              <p className="mt-8 max-w-xl text-xl leading-relaxed text-muted-foreground">
                Aprenda primeiros socorros de forma clara, prática e acessível. O S.O.S Saber transforma o conhecimento em ação.
              </p>
              <div className="mt-10 flex flex-wrap gap-4">
                <Button asChild size="lg" className="h-14 rounded-full px-8 text-lg font-semibold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20">
                  <Link to={user ? "/dashboard" : "/auth"} search={user ? undefined : { mode: "signup" }}>Começar a aprender</Link>
                </Button>
                <Button asChild variant="ghost" size="lg" className="h-14 rounded-full px-8 text-lg border border-border hover:bg-accent">
                  <Link to="/modulos">Explorar módulos</Link>
                </Button>
              </div>
            </div>
            
            {/* Layer 4: Main Element (Closer/Faster) */}
            <div className="relative flex items-center justify-center lg:justify-end">
              <ParallaxLayer layer={4} className="relative z-30 flex items-center justify-center lg:justify-end">
                <div className="aspect-square w-full max-w-md overflow-hidden rounded-3xl bg-gradient-to-tr from-primary/10 to-accent/20 shadow-2xl ring-1 ring-border/50">
                  <img 
                    src="https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?auto=format&fit=crop&q=80&w=2000" 
                    alt="Profissionais de saúde em treinamento"
                    className="h-full w-full object-cover"
                    loading="eager"
                  />
                  {/* Floating indicator */}
                  <div className="absolute bottom-6 left-6 right-6 p-4 rounded-2xl bg-background/80 backdrop-blur-md border border-border shadow-lg">
                    <div className="flex items-center gap-3">
                      <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                        <TrendingUp className="size-5" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Aproveitamento</p>
                        <p className="text-lg font-bold">85% Média Global</p>
                      </div>
                    </div>
                  </div>
                </div>
              </ParallaxLayer>
            </div>
          </div>
        </section>
      </ParallaxScrolling>

      {/* How it Works */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Uma jornada estruturada</h2>
        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { step: "01", title: "Aprenda", text: "Teoria clara e objetiva", icon: BookOpen },
            { step: "02", title: "Assista", text: "Vídeos demonstrativos", icon: LifeBuoy },
            { step: "03", title: "Pratique", text: "Situações interativas", icon: Search },
            { step: "04", title: "Avalie", text: "Simulados contextualizados", icon: TrendingUp },
            { step: "05", title: "Conclua", text: "Certificado de conclusão", icon: Award },
          ].map((item) => (
            <div key={item.step} className="group relative flex flex-col gap-4 rounded-3xl p-8 transition-all hover:bg-accent/50 border border-transparent hover:border-border/50">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-primary/60">{item.step}</span>
                <item.icon className="size-5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div>
                <h3 className="text-xl font-bold">{item.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bento Grid Features */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Capacidades S.O.S</h2>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 soft-card p-8 border border-border flex flex-col justify-between h-[300px]">
            <BookOpen className="size-8 text-primary" />
            <div>
              <h3 className="text-2xl font-bold">Módulos Estruturados</h3>
              <p className="mt-2 text-muted-foreground max-w-md">Trilha de aprendizagem linear, do nível básico ao avançado, com foco em retenção de conhecimento.</p>
            </div>
          </div>
          <div className="soft-card p-8 border border-border flex flex-col justify-between h-[300px]">
             <CheckCircle2 className="size-8 text-primary" />
             <div>
              <h3 className="text-xl font-bold">Certificados</h3>
              <p className="mt-2 text-sm text-muted-foreground">Reconhecimento por módulo e formação completa.</p>
            </div>
          </div>
          <div className="soft-card p-8 border border-border flex flex-col justify-between h-[300px]">
             <TrendingUp className="size-8 text-primary" />
             <div>
              <h3 className="text-xl font-bold">Progresso</h3>
              <p className="mt-2 text-sm text-muted-foreground">Monitoramento de tempo, tentativas e aproveitamento.</p>
            </div>
          </div>
          <div className="md:col-span-2 soft-card p-8 border border-border flex flex-col justify-between h-[300px]">
             <Phone className="size-8 text-primary" />
             <div>
              <h3 className="text-2xl font-bold">Unidades & Emergência</h3>
              <p className="mt-2 text-muted-foreground">Acesso rápido a números de emergência (192/190/193) e unidades de saúde próximas.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Center */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="soft-card bg-primary text-primary-foreground p-12 rounded-3xl">
          <h2 className="text-3xl font-extrabold tracking-tight">Sempre disponível quando precisar</h2>
          <p className="mt-4 text-primary-foreground/90 max-w-xl text-lg leading-relaxed">
            Nossa seção de Unidades e Emergência fornece acesso direto a números de socorro e localização de serviços de saúde próximos em momentos críticos.
          </p>
          <div className="mt-10 flex gap-4">
            <Button asChild variant="secondary" size="lg" className="rounded-full">
              <Link to="/consulta">Acessar Unidades e Emergência</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 text-center">
        <h2 className="text-4xl font-extrabold tracking-tight">Prepare-se para saber como agir.</h2>
        <div className="mt-10">
          <Button asChild size="lg" className="h-14 rounded-full px-12 text-lg bg-primary hover:bg-primary/90">
            <Link to="/auth" search={{ mode: "signup" }}>Começar agora</Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-border bg-surface py-12">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="text-sm text-muted-foreground">
            <p>© {new Date().getFullYear()} S.O.S Saber.</p>
            <p className="mt-1 text-xs">Conteúdo educativo, não substitui treinamento presencial certificado.</p>
          </div>
          <p className="text-sm font-semibold">Emergências: SAMU 192 · Polícia 190 · Bombeiros 193</p>
        </div>
      </footer>
    </div>
  );
}

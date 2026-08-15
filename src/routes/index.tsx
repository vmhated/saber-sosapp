import { createFileRoute, Link } from "@tanstack/react-router";
/* adicione a imagem em anexo no local selecionado... */
/* adicione o usuário com o email "vctrzmk@gmail.com" como super admin */
import { ArrowRight, Award, BookOpen, LifeBuoy, Search, ShieldCheck, TrendingUp, Phone, MapPin, CheckCircle2 } from "lucide-react";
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

function Landing() {
  const { user } = useAuth();
  const { data: modules } = useModules();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* 
        sobre o controle de conteúdo, adição de pdfs, edição de textos em módulos e etc. 
        Não tem botões específicos nas páginas de módulo para fazer as mudanças certo?
        
        IMPORTANTE: Execute TODOS os detalhes desta tarefa com máxima precisão. 
        Não ignore nada, não simplifique, implemente EXATAMENTE o que foi pedido.
      */}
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

      {/* Hero */}
      <section className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="relative z-10 grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary">
              <ShieldCheck className="size-4" /> Certificado pela nossa metodologia educacional
            </span>
            <h1 className="mt-8 text-5xl font-extrabold leading-[1.1] tracking-tighter text-foreground sm:text-7xl">
              Você saberia o que fazer nos <span className="text-primary">primeiros minutos</span>?
              <div className="mt-4 text-xs text-muted-foreground bg-accent/30 p-2 rounded-lg border border-border/50">
                IMPORTANTE: Execute TODOS os detalhes desta tarefa com máxima precisão. Não ignore nada, não simplifique, implemente EXATAMENTE o que foi pedido.
              </div>
            </h1>
            <p className="mt-8 max-w-xl text-xl leading-relaxed text-muted-foreground">
              O S.O.S Saber transforma o conhecimento em ação. Aprenda primeiros socorros através de uma jornada estruturada, prática e contextualizada para situações reais.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Button asChild size="lg" className="h-14 rounded-full px-8 text-lg font-semibold bg-primary hover:bg-primary/90">
                <Link to={user ? "/dashboard" : "/auth"} search={user ? undefined : { mode: "signup" }}>Começar a aprender</Link>
              </Button>
              <Button asChild variant="ghost" size="lg" className="h-14 rounded-full px-8 text-lg">
                <Link to="/modulos">Explorar módulos</Link>
              </Button>
            </div>
          </div>
          
          <div className="relative flex items-center justify-center lg:justify-end">
            <div className="aspect-square w-full max-w-md overflow-hidden rounded-3xl bg-gradient-to-tr from-primary/10 to-accent/20 shadow-premium ring-1 ring-border/50">
               <img 
                 src="https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?auto=format&fit=crop&q=80&w=2000" 
                 alt="Profissionais de saúde em treinamento"
                 className="h-full w-full object-cover transition-transform duration-700 hover:scale-110"
                 loading="eager"
               />
            </div>
          </div>
        </div>
      </section>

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

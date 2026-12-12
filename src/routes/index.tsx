import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, Award, BookOpen, CheckCircle2, Phone, TrendingUp } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useModules } from "@/hooks/use-platform";
import { Logo } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import React from "react";

const HERO_IMAGE = "/images/hero-doctor.webp";

function HeaderNavLink({ to, children }: { to: string; children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = pathname === to || pathname.startsWith(`${to}/`);
  return (
    <Link
      to={to}
      className={cn(
        "flex min-h-11 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
        active ? "text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}

const STEPS = [
  { title: "Absorção", desc: "Teoria de alta densidade apresentada de forma minimalista." },
  { title: "Visualização", desc: "Demonstrações em vídeo com foco em precisão gestual." },
  { title: "Simulação", desc: "Ambientes interativos para prática sob pressão cognitiva." },
];

const FOOTER_TITLE = "mb-2 text-sm font-bold text-foreground";
const FOOTER_LINK =
  "flex min-h-11 items-center text-sm text-muted-foreground transition-colors hover:text-foreground sm:min-h-9";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "S.O.S Saber — Domine os Primeiros Socorros com Excelência" },
      {
        name: "description",
        content:
          "A plataforma definitiva para aprendizado de primeiros socorros. Módulos imersivos, simulados de elite e certificação profissional.",
      },
      { property: "og:title", content: "S.O.S Saber — Excelência em Primeiros Socorros" },
      {
        property: "og:description",
        content: "Transforme conhecimento em ação imediata com nossa metodologia premiada.",
      },
      { property: "og:url", content: "https://saber-sosapp.lovable.app/" },
      { name: "twitter:title", content: "S.O.S Saber Premium" },
      {
        name: "twitter:description",
        content: "Aprenda com os melhores, salve vidas com precisão.",
      },
    ],
    links: [
      { rel: "canonical", href: "https://saber-sosapp.lovable.app/" },
      { rel: "preload", as: "image", href: HERO_IMAGE, fetchPriority: "high" },
    ],
  }),
  component: Landing,
});

function FeatureCard({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="premium-card card-pad flex items-start gap-4 md:flex-col md:gap-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <h3 className="text-lg font-bold sm:text-xl">{title}</h3>
        <p className="mt-1.5 text-pretty leading-relaxed text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}

function Landing() {
  const { user } = useAuth();
  const { data: modules } = useModules();

  const startLink = user ? (
    <Link to="/dashboard">
      Continuar formação <ArrowRight />
    </Link>
  ) : (
    <Link to="/auth" search={{ mode: "signup" }}>
      Iniciar formação <ArrowRight />
    </Link>
  );

  // Only facts the platform itself enforces; no usage or outcome claims.
  const facts = [
    { value: modules?.length ? String(modules.length) : "Trilha", label: "módulos em sequência" },
    { value: "85%", label: "de acerto para aprovar" },
    { value: "QR Code", label: "valida o certificado" },
  ];

  return (
    <div
      id="instruction-source"
      className="min-h-screen overflow-x-clip bg-background font-sans text-foreground antialiased selection:bg-primary/20"
    >
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6 lg:h-[72px]">
          {/* Below 360px the wordmark would push the sign-up button off the screen. */}
          <div className="min-[360px]:hidden">
            <Logo compact />
          </div>
          <div className="hidden min-[360px]:block">
            <Logo />
          </div>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegação principal">
            <HeaderNavLink to="/modulos">Módulos</HeaderNavLink>
            <HeaderNavLink to="/consulta">Biblioteca e S.O.S</HeaderNavLink>
            <HeaderNavLink to="/dashboard">Dashboard</HeaderNavLink>
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Button asChild variant="ghost" className="px-3 text-primary sm:px-4">
              <Link to="/consulta" aria-label="Emergência: telefones e unidades 24h">
                <Phone /> <span className="hidden sm:inline">Emergência</span>
              </Link>
            </Button>
            <Button asChild className="px-4 sm:px-6">
              {user ? (
                <Link to="/dashboard">Área do aluno</Link>
              ) : (
                <Link to="/auth" search={{ mode: "signup" }}>
                  Criar conta
                </Link>
              )}
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="bg-gradient-to-b from-primary/5 to-transparent">
          <div className="mx-auto grid max-w-6xl items-center gap-x-12 gap-y-8 px-4 pb-10 pt-8 sm:px-6 sm:pt-14 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
            <div className="duration-500 ease-out motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3">
              <h1
                className="text-balance font-extrabold leading-[1.05] tracking-tight"
                style={{ fontSize: "var(--text-fluid-hero)" }}
              >
                Conhecimento que <em className="text-primary">salva</em> vidas.
              </h1>
              <p className="mt-4 max-w-xl text-pretty text-[length:var(--text-fluid-lg)] leading-relaxed text-muted-foreground sm:mt-6">
                A plataforma de elite para domínio técnico de primeiros socorros. Aprenda com
                precisão cirúrgica e clareza absoluta.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  {startLink}
                </Button>
                <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
                  <Link to="/modulos">Explorar módulos</Link>
                </Button>
              </div>
            </div>

            <div className="mx-auto w-full max-w-sm overflow-hidden rounded-3xl bg-gradient-to-b from-primary/15 to-primary/5 px-4 pt-6 lg:max-w-none">
              <img
                src={HERO_IMAGE}
                alt="Ilustração de um instrutor de primeiros socorros de jaleco e estetoscópio"
                width={860}
                height={853}
                fetchPriority="high"
                decoding="async"
                className="mx-auto h-auto w-full max-w-md"
              />
            </div>

            <dl className="grid grid-cols-3 divide-x divide-border border-y border-border py-4 lg:col-span-2 lg:mt-4">
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className="flex min-w-0 flex-col-reverse justify-end px-3 first:pl-0 last:pr-0 sm:px-6"
                >
                  <dt className="text-xs leading-snug text-muted-foreground sm:text-sm">
                    {fact.label}
                  </dt>
                  <dd className="whitespace-nowrap text-lg font-extrabold tracking-tight sm:text-2xl">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="section-y mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-balance text-[length:var(--text-fluid-2xl)] font-extrabold leading-tight">
              Capacidades de elite
            </h2>
            <p className="mt-3 text-pretty text-[length:var(--text-fluid-base)] leading-relaxed text-muted-foreground">
              Desenvolvido para profissionais e cidadãos que exigem o melhor em formação técnica.
            </p>
          </div>

          <div className="mt-6 grid gap-3 sm:mt-10 sm:gap-4 md:grid-cols-3">
            <div className="card-pad flex flex-col gap-5 rounded-2xl bg-primary text-white md:col-span-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/15">
                  <Phone className="size-5" aria-hidden />
                </span>
                <div className="max-w-xl">
                  <h3 className="text-lg font-bold sm:text-xl">Central S.O.S</h3>
                  <p className="mt-1.5 text-pretty leading-relaxed text-white/90">
                    Telefones de emergência e busca por unidades de saúde 24h perto de você.
                  </p>
                </div>
              </div>
              <Button
                asChild
                className="w-full shrink-0 bg-white text-[#b71c1c] hover:bg-white/90 md:w-auto"
              >
                <Link to="/consulta">Abrir Central S.O.S</Link>
              </Button>
            </div>
            <FeatureCard icon={BookOpen} title="Módulos estruturados">
              Uma trilha linear que guia você por procedimentos complexos com simplicidade e rigor
              técnico.
            </FeatureCard>
            <FeatureCard icon={Award} title="Certificação">
              Reconhecimento técnico por excelência em formação.
            </FeatureCard>
            <FeatureCard icon={TrendingUp} title="Análise técnica">
              Métricas detalhadas de aproveitamento e tempo de estudo.
            </FeatureCard>
          </div>
        </section>

        <section className="section-y border-y border-border bg-surface/60">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
            <div>
              <h2 className="text-balance text-[length:var(--text-fluid-2xl)] font-extrabold leading-tight">
                A jornada da maestria
              </h2>
              <ol className="mt-6 sm:mt-8">
                {STEPS.map((step, i) => (
                  <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
                    {i < STEPS.length - 1 && (
                      <span
                        className="absolute bottom-1 left-[19px] top-11 w-0.5 rounded-full bg-border"
                        aria-hidden
                      />
                    )}
                    <span
                      className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-bold text-white"
                      aria-hidden
                    >
                      {i + 1}
                    </span>
                    <div className="pt-1.5">
                      <h3 className="text-lg font-bold">{step.title}</h3>
                      <p className="mt-1 text-pretty leading-relaxed text-muted-foreground">
                        {step.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <figure className="relative">
              <img
                src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=900"
                alt="Treinamento prático de primeiros socorros"
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full rounded-3xl object-cover"
              />
              <figcaption className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold shadow-soft">
                <CheckCircle2 className="size-4 text-success" aria-hidden />
                Certificado verificável
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="section-y mx-auto max-w-6xl px-4 text-center sm:px-6">
          <h2 className="text-balance text-[length:var(--text-fluid-3xl)] font-extrabold leading-tight">
            Esteja <em className="text-primary">pronto</em>.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-[length:var(--text-fluid-lg)] leading-relaxed text-muted-foreground">
            A diferença entre o hesitar e o agir com precisão é o seu treinamento.
          </p>
          <Button asChild size="lg" className="mt-6 w-full sm:mt-8 sm:w-auto">
            {startLink}
          </Button>
        </section>
      </main>

      <footer className="border-t border-border pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-8 md:flex-row">
            <div className="max-w-sm">
              <Logo />
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Elevando o padrão da educação em primeiros socorros através de design sofisticado e
                rigor científico.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-6 sm:gap-16">
              <div>
                <p className={FOOTER_TITLE}>Plataforma</p>
                <ul>
                  <li>
                    <Link to="/modulos" className={FOOTER_LINK}>
                      Módulos
                    </Link>
                  </li>
                  <li>
                    <Link to="/consulta" className={FOOTER_LINK}>
                      Biblioteca e S.O.S
                    </Link>
                  </li>
                  <li>
                    <Link to="/dashboard" className={FOOTER_LINK}>
                      Dashboard
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <p className={FOOTER_TITLE}>Acesso rápido</p>
                <ul>
                  <li>
                    <Link to="/busca" search={{ q: "" }} className={FOOTER_LINK}>
                      Buscar conteúdos
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/certificados/validar/$code"
                      params={{ code: "CONSULTA" }}
                      className={FOOTER_LINK}
                    >
                      Validar certificado
                    </Link>
                  </li>
                  <li>
                    <Link to="/auth" search={{ mode: "login" }} className={FOOTER_LINK}>
                      Entrar
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-border pt-5 text-sm text-muted-foreground md:flex-row md:justify-between">
            <p>© {new Date().getFullYear()} S.O.S Saber. Todos os direitos reservados.</p>
            <p>Emergências: SAMU 192, Polícia 190, Bombeiros 193</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, Phone } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useModules } from "@/hooks/use-platform";
import { Logo } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { FeatureCarousel } from "@/components/landing/FeatureCarousel";
import { HERO_IMAGE, HeroStage } from "@/components/landing/HeroStage";
import { JourneySteps } from "@/components/landing/JourneySteps";
import { LightField, LiquidGlass } from "@/components/landing/LiquidGlass";
import { cn } from "@/lib/utils";
import React from "react";

function HeaderNavLink({ to, children }: { to: string; children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = pathname === to || pathname.startsWith(`${to}/`);
  return (
    <Link
      to={to}
      className={cn(
        "flex min-h-11 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
        active ? "text-primary" : "text-foreground/75 hover:bg-foreground/5 hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}

const FOOTER_TITLE = "mb-2 text-sm font-bold text-foreground";
const FOOTER_LINK =
  "flex min-h-11 items-center text-sm text-muted-foreground transition-colors hover:text-foreground sm:min-h-9";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "S.O.S Saber | Aprenda primeiros socorros com aulas e simulados" },
      {
        name: "description",
        content:
          "Aprenda primeiros socorros no S.O.S Saber com vídeos, atividades e simulados. Consulte a biblioteca de emergências e conquiste certificados por módulo.",
      },
      { property: "og:title", content: "S.O.S Saber | Ensino de primeiros socorros" },
      {
        property: "og:description",
        content: "Vídeos, atividades, simulados e biblioteca de primeiros socorros. Aprenda no seu ritmo com a trilha do S.O.S Saber.",
      },
      { property: "og:url", content: "https://saber-sosapp.lovable.app/" },
      { property: "og:type", content: "website" },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "S.O.S Saber | Ensino de primeiros socorros" },
      {
        name: "twitter:description",
        content: "Aprenda primeiros socorros com vídeos, atividades e simulados. Consulte emergências e acompanhe sua formação.",
      },
    ],
    links: [
      { rel: "canonical", href: "https://saber-sosapp.lovable.app/" },
      { rel: "preload", as: "image", href: HERO_IMAGE, fetchPriority: "high" },
    ],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": "https://saber-sosapp.lovable.app/#webpage",
        url: "https://saber-sosapp.lovable.app/",
        name: "S.O.S Saber | Ensino de primeiros socorros",
        description: "Aprendizado de primeiros socorros com vídeos, atividades, simulados e certificados.",
        inLanguage: "pt-BR",
        isPartOf: { "@id": "https://saber-sosapp.lovable.app/#website" },
        about: { "@type": "Thing", name: "Primeiros socorros" },
        keywords: ["S.O.S Saber", "SOS Saber", "ensino de primeiros socorros", "simulados de primeiros socorros"],
      }),
    }],
  }),
  component: Landing,
});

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
      <header className="sticky top-0 z-50 px-2 pt-[calc(0.5rem+env(safe-area-inset-top))] sm:px-4">
        <LiquidGlass
          refract
          className="mx-auto flex h-14 max-w-[1140px] items-center justify-between gap-2 rounded-full bg-background/65 pl-3 dark:bg-background/80 pr-1.5 sm:h-16 sm:pl-5 sm:pr-2.5"
        >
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
        </LiquidGlass>
      </header>

      <main>
        {/* Slides under the floating header, so the glass has light to bend from the start. */}
        <section className="relative -mt-16 pt-16 sm:-mt-[4.5rem] sm:pt-[4.5rem]">
          <LightField className="opacity-60 [mask-image:linear-gradient(#000_55%,transparent)] dark:opacity-30" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-x-12 gap-y-8 px-4 pb-10 pt-8 sm:px-6 sm:pt-14 lg:grid-cols-[1.1fr_0.9fr] lg:pb-20 lg:pt-14">
            <div className="duration-500 ease-out motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3">
              <h1
                className="text-balance font-extrabold leading-[1.05] tracking-tight"
                style={{ fontSize: "var(--text-fluid-hero)" }}
              >
                Conhecimento que <em className="text-primary">salva</em> vidas.
              </h1>
              <p className="mt-4 max-w-xl text-pretty text-[length:var(--text-fluid-lg)] leading-relaxed text-muted-foreground sm:mt-6">
                Aprenda primeiros socorros com aulas em vídeo, atividades práticas e simulados. Ao
                concluir cada módulo, você recebe um certificado com QR Code.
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

            <HeroStage facts={facts} />
          </div>
        </section>

        <FeatureCarousel moduleTitles={(modules ?? []).map((m) => m.title)} />
        <JourneySteps />

        <section className="section-y mx-auto max-w-6xl px-4 sm:px-6">
          <div className="relative isolate overflow-hidden rounded-3xl bg-primary px-5 py-12 text-center text-white sm:px-10 sm:py-20">
            <div
              className="absolute -left-1/4 -top-1/2 -z-10 aspect-square w-full rounded-full bg-[radial-gradient(closest-side,rgb(255_138_101/0.75),transparent)]"
              aria-hidden
            />
            <h2 className="text-balance text-[length:var(--text-fluid-3xl)] font-extrabold leading-tight">
              Esteja pronto para agir.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-pretty text-[length:var(--text-fluid-lg)] leading-relaxed">
              Em uma emergência, os primeiros minutos contam. Comece pela primeira aula, no seu ritmo.
            </p>
            <Button
              asChild
              size="lg"
              className="mt-6 w-full bg-white text-[#b71c1c] hover:bg-white/90 sm:mt-8 sm:w-auto"
            >
              {startLink}
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-8 md:flex-row">
            <div className="max-w-sm">
              <Logo />
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Aulas, simulados e certificados de primeiros socorros. Conteúdo educativo: em uma
                emergência, ligue 192.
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
            <p className="flex gap-4">
              <Link to="/termos" className="hover:text-foreground">
                Termos de Uso
              </Link>
              <Link to="/privacidade" className="hover:text-foreground">
                Privacidade
              </Link>
            </p>
            <p>Emergências: SAMU 192, Polícia 190, Bombeiros 193</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

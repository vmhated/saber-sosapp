import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  BookOpen,
  LifeBuoy,
  Search,
  ShieldCheck,
  TrendingUp,
  Phone,
  CheckCircle2,
  Activity,
  Star,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Logo } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import heroImage from "@/assets/chatgpt_doctor.png.asset.json";

const MotionLink = motion.create(Link);

function HeaderNavLink({ to, children }: { to: string; children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = pathname === to || pathname.startsWith(`${to}/`);
  return (
    <MotionLink
      to={to}
      className={cn(
        "relative whitespace-nowrap px-3 py-1.5 text-sm font-black uppercase tracking-widest transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-full",
        active ? "text-primary" : "text-muted-foreground hover:text-primary",
      )}
      whileHover={{ scale: 1.05, y: -1 }}
      whileTap={{ scale: 0.95 }}
      animate={active ? { scale: 1.02 } : { scale: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
    >
      {children}
      {active && (
        <motion.span
          layoutId="landingActiveIndicator"
          className="pointer-events-none absolute inset-0 rounded-full bg-primary/10 -z-10"
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          aria-hidden
        />
      )}
    </MotionLink>
  );
}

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
      { rel: "preload", as: "image", href: heroImage.url, fetchPriority: "high" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user } = useAuth();
  const reducedMotion = useReducedMotion();
  const revealProps = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.15 },
        transition: { duration: 0.45, ease: [0.23, 1, 0.32, 1] as const },
      };

  return (
    <div
      id="instruction-source"
      className="min-h-screen bg-background text-foreground font-sans antialiased selection:bg-primary/20 selection:text-primary overflow-x-hidden"
    >
      {/* 
        Responsiveness Audit Findings:
        - Hero title ("Conhecimento que salva vidas") needs overflow: visible and better word-breaking on mobile (380px) to avoid "o" clipping.
        - Header capsule navigation on mobile should be hidden or replaced by a compact trigger to save vertical space.
        - Bento grid cards need better touch targets (min 44x44px) for mobile learners.
      */}
      {/* Premium Header */}
      <header className="fixed top-0 z-[100] w-full border-b border-border/10 bg-background/60 backdrop-blur-3xl transition-all duration-500">
        <div className="mx-auto flex h-20 sm:h-24 max-w-7xl items-center justify-between px-3.5 sm:px-12 gap-2">
          <div className="flex-shrink-0">
            <Logo />
          </div>

          <nav className="hidden lg:flex items-center bg-surface/40 backdrop-blur-md border border-border/10 rounded-full px-8 py-2.5 gap-10">
            <HeaderNavLink to="/modulos">Módulos</HeaderNavLink>
            <HeaderNavLink to="/consulta">Biblioteca & S.O.S</HeaderNavLink>
            <div className="h-4 w-px bg-border/20" />
            <HeaderNavLink to="/dashboard">Dashboard</HeaderNavLink>
          </nav>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div className="hidden sm:block">
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-primary hover:bg-primary/5 rounded-full px-4 sm:px-6 font-black uppercase tracking-widest text-[10px]"
              >
                <Link to="/consulta">🚨 Emergência</Link>
              </Button>
            </div>

            {user ? (
              <Button
                asChild
                size="lg"
                className="h-10 sm:h-12 rounded-full bg-foreground text-background hover:bg-foreground/90 px-4 sm:px-8 font-black uppercase tracking-widest text-[11px] sm:text-xs shadow-premium"
              >
                <Link to="/dashboard">Área do Aluno</Link>
              </Button>
            ) : (
              <Button
                asChild
                size="lg"
                className="h-10 sm:h-12 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 px-4 sm:px-8 font-black uppercase tracking-widest text-[11px] sm:text-xs shadow-premium"
              >
                <Link to="/auth" search={{ mode: "signup" }}>
                  Começar Agora
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section: Full Height & Impact */}
        <div className="relative min-h-[90vh] pt-20 sm:pt-24 overflow-x-hidden">
          {/* Hero Background Gradient */}
          <div className="absolute inset-0 z-0">
            <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-background" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(229,57,53,0.05),transparent_50%)]" />
          </div>

          <section className="relative mx-auto max-w-[90rem] px-6 py-12 sm:px-12 lg:py-24 flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16 min-h-[calc(100vh-6rem)]">
            {/* Main Content Column */}
            <div className="flex-1 max-w-3xl text-left relative z-30">
              <motion.div
                className="mb-8 inline-flex items-center gap-3 rounded-full border border-primary/20 bg-primary/5 px-6 py-2 text-xs font-black uppercase tracking-[0.2em] text-primary w-fit"
                initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                whileHover={reducedMotion ? undefined : { scale: 1.03 }}
              >
                <Star className="size-3 fill-primary animate-pulse" /> Excelência em Treinamento
              </motion.div>

              <motion.h1
                className="font-black leading-[1.1] tracking-tighter text-premium-gradient py-2 relative z-30 overflow-visible break-words pr-4 sm:pr-0"
                style={{ fontSize: "var(--text-fluid-hero)", width: "100%" }}
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
              >
                Conhecimento que <br />{" "}
                <motion.span
                  className="text-primary italic inline-block"
                  style={{
                    backgroundImage: "none",
                    WebkitBackgroundClip: "initial",
                    WebkitTextFillColor: "initial",
                    color: "var(--primary)",
                  }}
                  whileHover={reducedMotion ? undefined : { scale: 1.05, rotate: -1 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  salva
                </motion.span>{" "}
                vidas.
              </motion.h1>

              <motion.p
                className="mt-8 text-balance text-[length:var(--text-fluid-xl)] font-medium leading-relaxed text-muted-foreground max-w-2xl"
                initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.4 }}
              >
                A plataforma de elite para domínio técnico de primeiros socorros. Aprenda com
                precisão cirúrgica e clareza absoluta.
              </motion.p>

              <motion.div
                className="mt-10 sm:mt-12 flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-6"
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.4 }}
              >
                <Button
                  asChild
                  size="lg"
                  className="h-14 sm:h-16 rounded-full px-8 sm:px-12 text-base sm:text-lg font-black bg-primary hover:bg-primary/90 shadow-premium group"
                >
                  <Link
                    to={user ? "/dashboard" : "/auth"}
                    search={user ? undefined : { mode: "signup" }}
                  >
                    INICIAR FORMAÇÃO{" "}
                    <ArrowRight className="ml-3 size-5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  size="lg"
                  className="h-14 sm:h-16 rounded-full px-8 sm:px-12 text-base sm:text-lg font-bold border border-border/40 hover:bg-accent"
                >
                  <Link to="/modulos">Explorar Metodologia</Link>
                </Button>
              </motion.div>

              <div className="mt-12 sm:mt-16 grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
                {[
                  { label: "Módulos de Elite", val: "12+", icon: BookOpen },
                  { label: "Vidas Salvas", val: "50k+", icon: Activity },
                  { label: "Certificação APH", val: "100%", icon: Award },
                ].map((stat, i) => (
                  <motion.div
                    key={stat.label}
                    className="p-4 rounded-2xl bg-surface/50 border border-border/50 last:col-span-2 sm:last:col-span-1"
                    initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + i * 0.06, duration: 0.35 }}
                    whileHover={
                      reducedMotion ? undefined : { y: -4, borderColor: "var(--primary)" }
                    }
                  >
                    <stat.icon className="size-5 text-primary mb-2" />
                    <div className="text-xl font-black">{stat.val}</div>
                    <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">
                      {stat.label}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Visual Column */}
            <div className="flex-1 w-full max-w-xl lg:max-w-2xl relative">
              <div className="relative aspect-[4/5] lg:aspect-square overflow-hidden rounded-[3rem] bg-gradient-to-br from-primary/10 to-transparent border border-primary/5 shadow-premium group">
                <img
                  src={heroImage.url}
                  alt="Instrutor S.O.S Saber de Primeiros Socorros"
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent z-10" />

                {/* Floating Badge */}
                <motion.div
                  className="absolute bottom-6 sm:bottom-10 left-1/2 -translate-x-1/2 z-20 w-[90%]"
                  initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25, duration: 0.45 }}
                >
                  <div className="p-4 sm:p-6 rounded-2xl flex items-center gap-4 sm:gap-5 shadow-premium backdrop-blur-xl border border-border/60 bg-card/90 dark:bg-card/85">
                    <div className="size-12 sm:size-14 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-lift shrink-0">
                      <ShieldCheck className="size-6 sm:size-7" />
                    </div>
                    <div className="text-left min-w-0">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-1">
                        Metodologia de Elite
                      </p>
                      <p className="text-lg sm:text-xl font-black text-foreground truncate">
                        Domínio Técnico APH
                      </p>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Decorative Elements */}
              <div className="absolute -top-10 -right-10 size-40 bg-primary/10 rounded-full blur-[80px] -z-10" />
              <div className="absolute -bottom-10 -left-10 size-60 bg-primary/5 rounded-full blur-[100px] -z-10" />
            </div>
          </section>
        </div>

        {/* Bento Grid Features Section */}
        <motion.section
          {...revealProps}
          className="relative z-20 mx-auto max-w-7xl px-6 py-[clamp(4rem,10vh,10rem)] sm:px-8"
        >
          <div className="mb-20 text-center max-w-3xl mx-auto">
            <h2
              className="text-balance font-black tracking-[-0.03em] leading-[0.95] text-premium-gradient uppercase"
              style={{ fontSize: "var(--text-fluid-4xl)" }}
            >
              Capacidades de Elite
            </h2>
            <p className="mt-6 text-[length:var(--text-fluid-lg)] text-muted-foreground font-medium">
              Desenvolvido para profissionais e cidadãos que exigem o melhor em formação técnica.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[minmax(260px,auto)] md:grid-rows-[320px_320px_auto]">
            {/* Main Feature - Large */}
            <div className="reveal-item md:col-span-2 md:row-span-2 premium-card p-8 sm:p-12 flex flex-col justify-end overflow-hidden group relative min-h-[380px] md:min-h-0">
              <div className="absolute top-0 right-0 p-6 sm:p-12 opacity-5 transition-transform group-hover:scale-110 duration-700">
                <BookOpen className="size-48 sm:size-96" strokeWidth={0.5} />
              </div>
              <div className="relative z-10">
                <div className="size-14 sm:size-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-6 sm:mb-8 shadow-soft">
                  <BookOpen className="size-7 sm:size-8" />
                </div>
                <h3 className="text-3xl sm:text-4xl font-black tracking-tight leading-none mb-4 uppercase text-balance">
                  Módulos Estruturados
                </h3>
                <p className="text-lg sm:text-xl text-muted-foreground max-w-md font-medium leading-relaxed">
                  Nossa metodologia linear guia você através de procedimentos complexos com
                  simplicidade analítica e rigor técnico.
                </p>
              </div>
            </div>

            {/* Quick Access - Vertical High */}
            <div className="reveal-item premium-card p-10 flex flex-col justify-between bg-primary text-white border-none shadow-premium group">
              <div className="flex items-center justify-between">
                <Phone className="size-10 group-hover:animate-pulse" />
                <div className="px-3 py-1 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-widest">
                  Instantâneo
                </div>
              </div>
              <div>
                <h3 className="text-3xl font-black tracking-tight leading-tight mb-4 uppercase">
                  Central S.O.S
                </h3>
                <p className="text-white/80 font-medium text-sm leading-relaxed">
                  Acesso geolocalizado a serviços de emergência e unidades de saúde em tempo real.
                </p>
                <Button
                  asChild
                  variant="secondary"
                  size="sm"
                  className="mt-6 rounded-full font-black px-6"
                >
                  <Link to="/consulta">ACESSAR AGORA</Link>
                </Button>
              </div>
            </div>

            {/* Certificates */}
            <div className="reveal-item premium-card p-8 flex flex-col justify-between group">
              <Award className="size-10 text-primary transition-transform group-hover:rotate-12" />
              <div>
                <h3 className="text-2xl font-black tracking-tight uppercase mb-2">Certificação</h3>
                <p className="text-muted-foreground text-sm font-medium">
                  Reconhecimento técnico por excelência em formação.
                </p>
              </div>
            </div>

            {/* Progress — full-width row so the 2x2 + 1 + 1 layout has no orphan cell */}
            <div className="reveal-item premium-card p-8 flex flex-col justify-between gap-6 group md:col-span-3 md:flex-row md:items-end">
              <TrendingUp className="size-10 text-primary transition-transform group-hover:scale-110" />
              <div className="md:text-right md:max-w-md">
                <h3 className="text-2xl font-black tracking-tight uppercase mb-2">
                  Análise Técnica
                </h3>
                <p className="text-muted-foreground text-sm font-medium">
                  Métricas detalhadas de aproveitamento e retenção.
                </p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Methodology Section: The 8pt Grid & Visual Rhythm */}
        <motion.section
          {...revealProps}
          className="bg-surface/50 py-[clamp(4rem,10vh,10rem)] border-y border-border/50"
        >
          <div className="mx-auto max-w-7xl px-6 sm:px-8">
            <div className="flex flex-col lg:flex-row gap-20 items-center">
              <div className="lg:w-1/2">
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary mb-6 block">
                  O PROCESSO
                </span>
                <h2
                  className="text-balance font-black tracking-[-0.03em] leading-[0.95] mb-12 uppercase text-premium-gradient"
                  style={{ fontSize: "var(--text-fluid-4xl)" }}
                >
                  A Jornada da <br />
                  <span className="text-primary">Maestria</span>
                </h2>

                <div className="space-y-12">
                  {[
                    {
                      step: "01",
                      title: "Absorção",
                      desc: "Teoria de alta densidade apresentada de forma minimalista.",
                      icon: BookOpen,
                    },
                    {
                      step: "02",
                      title: "Visualização",
                      desc: "Demonstrações em vídeo com foco em precisão gestual.",
                      icon: LifeBuoy,
                    },
                    {
                      step: "03",
                      title: "Simulação",
                      desc: "Ambientes interativos para prática sob pressão cognitiva.",
                      icon: Search,
                    },
                  ].map((item) => (
                    <div key={item.step} className="flex gap-8 group">
                      <span className="text-4xl font-black text-primary/20 transition-colors group-hover:text-primary/60">
                        {item.step}
                      </span>
                      <div>
                        <h3 className="text-2xl font-black tracking-tight uppercase mb-2">
                          {item.title}
                        </h3>
                        <p className="text-muted-foreground font-medium max-w-sm">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="lg:w-1/2 relative">
                <div className="premium-card aspect-square max-w-md mx-auto overflow-hidden rotate-3 shadow-premium transition-transform hover:rotate-0 duration-700">
                  <img
                    src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=900"
                    alt="Treinamento prático de primeiros socorros"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-10 -left-10 glass-card p-8 rounded-3xl -rotate-6 hidden sm:block shadow-premium">
                  <CheckCircle2 className="size-10 text-primary mb-4" />
                  <p className="text-2xl font-black">
                    Certificado <br />
                    Válido
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Final CTA Section */}
        <motion.section
          {...revealProps}
          className="relative mx-auto max-w-7xl px-6 py-[clamp(6rem,15vh,15rem)] sm:px-8 text-center"
        >
          <div className="relative z-10">
            <h2 className="text-[length:var(--text-fluid-hero)] leading-none font-black tracking-tight text-premium-gradient uppercase mb-12 py-2">
              Esteja <span className="text-primary italic pr-[0.08em]">Pronto</span>.
            </h2>
            <p className="text-[length:var(--text-fluid-xl)] text-muted-foreground font-medium max-w-2xl mx-auto mb-16">
              A diferença entre o hesitar e o agir com precisão é o seu treinamento.
            </p>

            <div>
              <Button
                asChild
                size="lg"
                className="h-16 sm:h-20 rounded-full px-10 sm:px-16 text-lg sm:text-xl font-black bg-primary hover:bg-primary/90 shadow-premium"
              >
                <Link to="/auth" search={{ mode: "signup" }}>
                  INICIAR AGORA
                </Link>
              </Button>
            </div>
          </div>
        </motion.section>
      </main>

      {/* Premium Footer */}
      <footer className="border-t border-border/40 bg-background py-20">
        <div className="mx-auto max-w-7xl px-6 sm:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start gap-12 mb-20">
            <div className="max-w-sm">
              <Logo />
              <p className="mt-8 text-sm text-muted-foreground font-medium leading-relaxed">
                Elevando o padrão da educação em primeiros socorros através de design sofisticado e
                rigor científico.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-12">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-6">
                  Plataforma
                </p>
                <ul className="space-y-4 text-sm font-bold text-muted-foreground">
                  <li>
                    <Link to="/modulos" className="hover:text-foreground transition-colors">
                      Metodologia
                    </Link>
                  </li>
                  <li>
                    <Link to="/consulta" className="hover:text-foreground transition-colors">
                      Biblioteca & S.O.S
                    </Link>
                  </li>
                  <li>
                    <Link to="/dashboard" className="hover:text-foreground transition-colors">
                      Dashboard
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-6">
                  Acesso Rápido
                </p>
                <ul className="space-y-4 text-sm font-bold text-muted-foreground">
                  <li>
                    <Link
                      to="/busca"
                      search={{ q: "" }}
                      className="hover:text-foreground transition-colors"
                    >
                      Buscar Conteúdos
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/certificados/validar/$code"
                      params={{ code: "CONSULTA" }}
                      className="hover:text-foreground transition-colors"
                    >
                      Validar Certificado
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/auth"
                      search={{ mode: "login" }}
                      className="hover:text-foreground transition-colors"
                    >
                      Entrar
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-8 pt-10 border-t border-border/20 md:flex-row md:items-center md:justify-between text-[11px] font-black uppercase tracking-[0.1em] text-muted-foreground/60">
            <div>
              <p>© {new Date().getFullYear()} S.O.S Saber. TODOS OS DIREITOS RESERVADOS.</p>
              <p className="mt-2 text-primary/40">TREINAMENTO DE ELITE · PADRÃO INTERNACIONAL</p>
            </div>
            <p>Emergências: SAMU 192 · Polícia 190 · Bombeiros 193</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

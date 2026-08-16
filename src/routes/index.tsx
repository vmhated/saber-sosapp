import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Award, BookOpen, LifeBuoy, Search, ShieldCheck, TrendingUp, Phone, CheckCircle2, Heart, Activity, Plus, Zap, Star } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Logo } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import React, { useEffect, Suspense, lazy } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import heroImage from "@/assets/imagem_para_tela_inicial_v2.png.asset.json";

// Lazy load heavy components and animations
const ParallaxScrolling = lazy(() => import("@/components/ui/parallax-scrolling").then(m => ({ default: m.ParallaxScrolling })));
const ParallaxLayer = lazy(() => import("@/components/ui/parallax-scrolling").then(m => ({ default: m.ParallaxLayer })));


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "S.O.S Saber — Domine os Primeiros Socorros com Excelência" },
      { name: "description", content: "A plataforma definitiva para aprendizado de primeiros socorros. Módulos imersivos, simulados de elite e certificação profissional." },
      { property: "og:title", content: "S.O.S Saber — Excelência em Primeiros Socorros" },
      { property: "og:description", content: "Transforme conhecimento em ação imediata com nossa metodologia premiada." },
      { name: "twitter:title", content: "S.O.S Saber Premium" },
      { name: "twitter:description", content: "Aprenda com os melhores, salve vidas com precisão." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user } = useAuth();
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);

  const { scrollY } = useScroll();
  const springConfig = { stiffness: 100, damping: 30, restDelta: 0.001 };
  
  // Refined transitions for entry only, removing scroll-based parallax/scale
  const textOpacity = useSpring(useTransform(scrollY, [0, 200], [1, 0.8]), springConfig);
  const heroScale = 1; // Removed scroll scale for better stability
  const h1Y = 0; // Removed scroll Y movement

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const handler = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);


  useEffect(() => {
    let ctx: gsap.Context;
    
    // Dynamically import GSAP to reduce initial bundle size
    const initAnimations = async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);

      ctx = gsap.context(() => {
        const sections = document.querySelectorAll(".reveal-section");
        sections.forEach((section) => {
          gsap.fromTo(
            section.querySelectorAll(".reveal-item"),
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.8,
              stagger: 0.05,
              ease: "power2.out",
              force3D: true,
              scrollTrigger: {
                trigger: section,
                start: "top 90%",
                toggleActions: "play none none reverse",
              },
            }
          );
        });
      });
    };

    initAnimations();
    return () => ctx?.revert();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans antialiased selection:bg-primary/20 selection:text-primary overflow-x-hidden">
      {/* Premium Header */}
      <header className="fixed top-0 z-[100] w-full border-b border-border/10 bg-background/60 backdrop-blur-2xl transition-all duration-500">
        <div className="mx-auto flex h-20 sm:h-24 max-w-7xl items-center justify-between px-6 sm:px-8">
          <Logo />
          <nav className="flex items-center gap-6">
            <div className="hidden items-center gap-6 lg:flex">
              <Link to="/modulos" className="text-sm font-semibold tracking-tight text-muted-foreground transition-colors hover:text-foreground">Metodologia</Link>
              <Link to="/consulta" className="text-sm font-semibold tracking-tight text-muted-foreground transition-colors hover:text-foreground">Unidades</Link>
            </div>
            <div className="h-6 w-px bg-border/20 hidden lg:block" />
            <Button asChild variant="outline" size="sm" className="hidden border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 sm:flex rounded-full px-6 font-bold tracking-tight">
              <Link to="/consulta">🚨 Emergência</Link>
            </Button>
            {user ? (
              <Button asChild size="sm" className="rounded-full bg-foreground text-background hover:bg-foreground/90 px-8 font-bold shadow-premium">
                <Link to="/dashboard">Dashboard</Link>
              </Button>
            ) : (
              <Button asChild size="sm" className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 px-8 font-bold shadow-premium">
                <Link to="/auth" search={{ mode: "signup" }}>Começar Agora</Link>
              </Button>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section: Full Height & Impact */}
      <Suspense fallback={<div className="min-h-screen pt-24" />}>
        <div className="relative min-h-[100vh] pt-24 overflow-x-hidden">
          {/* Main Video Background */}
          <div className="absolute inset-0 z-0">
            {!prefersReducedMotion ? (
              <video
                src="/videos/background-video-desktop.mp4"
                poster="/images/hero-poster.png"
                autoPlay
                muted
                loop
                playsInline
                className="h-full w-full object-cover opacity-30"
              />
            ) : (
              <div 
                className="h-full w-full bg-cover bg-center opacity-30"
                style={{ backgroundImage: 'url(/images/hero-poster.png)' }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-background via-transparent to-background" />
          </div>


        <section className="relative mx-auto max-w-7xl px-6 py-[clamp(3rem,8vh,8rem)] sm:px-8 lg:py-32 flex flex-col items-center text-center justify-center min-h-[calc(100vh-6rem)]">
          
          {/* Static Decorative Elements (Parallax layers removed) */}
          <div className="absolute inset-0 pointer-events-none z-0 opacity-[0.05]">
            <div className="absolute -left-[10%] top-[10%] text-primary animate-float">
              <Heart className="size-96" strokeWidth={0.5} />
            </div>
            <div className="absolute -right-[15%] bottom-[10%] text-primary animate-float" style={{ animationDelay: "-3s" }}>
              <Plus className="size-80" strokeWidth={0.5} />
            </div>
          </div>

          <div className="absolute inset-0 pointer-events-none z-0 opacity-[0.08]">
            <div className="absolute right-[5%] top-[20%] text-primary">
              <Activity className="size-48" strokeWidth={1} />
            </div>
            <div className="absolute left-[15%] bottom-[20%] text-primary">
              <Zap className="size-32" strokeWidth={1} />
            </div>
          </div>

          <motion.div 
            className="relative z-20 max-w-4xl"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.23, 1, 0.32, 1] }}
            style={{ y: h1Y, opacity: textOpacity, scale: heroScale }}
          >
            <motion.div 
              className="reveal-item mb-8 inline-flex items-center gap-3 rounded-full border border-primary/20 bg-primary/5 px-6 py-2 text-xs font-black uppercase tracking-[0.2em] text-primary"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.8 }}
            >
              <Star className="size-3 fill-primary" /> Excelência em Treinamento
            </motion.div>
            
            <motion.h1 
              className="reveal-item text-balance font-black leading-[1.05] tracking-tight text-premium-gradient py-2" 
              style={{ fontSize: 'var(--text-fluid-hero)' }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.8 }}
            >
              Conhecimento que <br /> <span className="text-primary italic text-reset-gradient">salva</span> vidas.
            </motion.h1>
            
            <motion.p 
              className="reveal-item mt-10 text-balance text-[var(--text-fluid-2xl)] font-medium leading-relaxed text-muted-foreground max-w-4xl mx-auto"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.8 }}
            >
              A plataforma de elite para domínio técnico de primeiros socorros. Aprenda com precisão cirúrgica e clareza absoluta.
            </motion.p>

            
            <motion.div 
              className="reveal-item mt-12 flex flex-col sm:flex-row items-center justify-center gap-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.8 }}
            >
              <Button asChild size="lg" className="h-16 rounded-full px-12 text-lg font-black bg-primary hover:bg-primary/90 shadow-premium transition-transform hover:scale-105 active:scale-95 group">
                <Link to={user ? "/dashboard" : "/auth"} search={user ? undefined : { mode: "signup" }}>
                  INICIAR FORMAÇÃO <ArrowRight className="ml-3 size-5 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button asChild variant="ghost" size="lg" className="h-16 rounded-full px-12 text-lg font-bold border border-border/40 hover:bg-accent transition-all">
                <Link to="/modulos">Explorar Metodologia</Link>
              </Button>
            </motion.div>
          </motion.div>

          {/* Hero Video Background Placeholder/Preview */}
          <div className="reveal-item mt-24 w-full max-w-6xl relative">
            <div className="relative aspect-video sm:aspect-[21/9] w-full overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] bg-surface shadow-premium ring-1 ring-border/50 group">
              {!prefersReducedMotion ? (
                <video
                  src="/videos/background-video-desktop.mp4"
                  poster="/images/hero-poster.png"
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-cover transition-transform duration-[2s] group-hover:scale-105 will-change-transform"
                />
              ) : (
                <img 
                  src="/images/hero-poster.png" 
                  alt="Elite Medical Training"
                  className="h-full w-full object-cover transition-transform duration-[2s] group-hover:scale-105"
                  loading="eager"
                />
              )}

              {/* Character Image Integration */}
              <div className="absolute right-0 bottom-0 h-full z-10 pointer-events-none hidden lg:block">
                <img 
                  src={doctorImage.url} 
                  alt="S.O.S Saber Doctor" 
                  className="h-[120%] w-auto object-contain object-bottom translate-y-[15%] transition-transform duration-700 group-hover:translate-y-[10%]"
                />
              </div>

              <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-10 left-10 right-10 flex flex-wrap items-end justify-between gap-6 pointer-events-none">
                <div className="glass-card p-6 rounded-2xl flex items-center gap-4 pointer-events-auto">
                  <div className="size-12 rounded-full bg-primary flex items-center justify-center text-white shadow-lift">
                    <TrendingUp className="size-6" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Padrão de Qualidade</p>
                    <p className="text-xl font-black">98.4% de Precisão Técnica</p>
                  </div>
                </div>
                <div className="flex -space-x-4 pointer-events-auto">
                  {[1,2,3,4].map(i => (
                    <div key={i} className="size-12 rounded-full border-4 border-background bg-muted flex items-center justify-center text-[10px] font-bold overflow-hidden">
                      <img src={`https://i.pravatar.cc/100?img=${i+10}`} alt="" />
                    </div>
                  ))}
                  <div className="size-12 rounded-full border-4 border-background bg-primary flex items-center justify-center text-white text-[10px] font-bold">
                    +2k
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        </div>
      </Suspense>

      {/* Bento Grid Features Section */}
      <section className="reveal-section relative z-20 mx-auto max-w-7xl px-6 py-[clamp(4rem,10vh,10rem)] sm:px-8">
        <div className="mb-20 text-center max-w-3xl mx-auto">
          <h2 className="reveal-item text-balance font-black tracking-[-0.06em] leading-[0.85] text-premium-gradient uppercase" style={{ fontSize: 'var(--text-fluid-4xl)' }}>
            Capacidades de Elite
          </h2>
          <p className="reveal-item mt-6 text-[var(--text-fluid-lg)] text-muted-foreground font-medium">
            Desenvolvido para profissionais e cidadãos que exigem o melhor em formação técnica.
          </p>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[320px]">
          {/* Main Feature - Large */}
          <div className="reveal-item md:col-span-2 md:row-span-2 premium-card p-12 flex flex-col justify-end overflow-hidden group relative">
            <div className="absolute top-0 right-0 p-12 opacity-5 transition-transform group-hover:scale-110 duration-700">
              <BookOpen className="size-96" strokeWidth={0.5} />
            </div>
            <div className="relative z-10">
              <div className="size-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-8 shadow-soft">
                <BookOpen className="size-8" />
              </div>
              <h3 className="text-4xl font-black tracking-tighter leading-none mb-4 uppercase">Módulos Estruturados</h3>
              <p className="text-xl text-muted-foreground max-w-md font-medium leading-relaxed">
                Nossa metodologia linear guia você através de procedimentos complexos com simplicidade analítica e rigor técnico.
              </p>
            </div>
          </div>

          {/* Quick Access - Vertical High */}
          <div className="reveal-item premium-card p-10 flex flex-col justify-between bg-primary text-white border-none shadow-premium group">
            <div className="flex items-center justify-between">
              <Phone className="size-10 group-hover:animate-pulse" />
              <div className="px-3 py-1 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-widest">Instantâneo</div>
            </div>
            <div>
              <h3 className="text-3xl font-black tracking-tighter leading-tight mb-4 uppercase">Central S.O.S</h3>
              <p className="text-white/80 font-medium text-sm leading-relaxed">
                Acesso geolocalizado a serviços de emergência e unidades de saúde em tempo real.
              </p>
              <Button asChild variant="secondary" size="sm" className="mt-6 rounded-full font-black px-6">
                <Link to="/consulta">ACESSAR AGORA</Link>
              </Button>
            </div>
          </div>

          {/* Certificates */}
          <div className="reveal-item premium-card p-8 flex flex-col justify-between group">
            <Award className="size-10 text-primary transition-transform group-hover:rotate-12" />
            <div>
              <h3 className="text-2xl font-black tracking-tighter uppercase mb-2">Certificação</h3>
              <p className="text-muted-foreground text-sm font-medium">Reconhecimento técnico por excelência em formação.</p>
            </div>
          </div>

          {/* Progress */}
          <div className="reveal-item premium-card p-8 flex flex-col justify-between group">
            <TrendingUp className="size-10 text-primary transition-transform group-hover:scale-110" />
            <div>
              <h3 className="text-2xl font-black tracking-tighter uppercase mb-2">Análise Técnica</h3>
              <p className="text-muted-foreground text-sm font-medium">Métricas detalhadas de aproveitamento e retenção.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Methodology Section: The 8pt Grid & Visual Rhythm */}
      <section className="reveal-section bg-surface/50 py-[clamp(4rem,10vh,10rem)] border-y border-border/50">
        <div className="mx-auto max-w-7xl px-6 sm:px-8">
          <div className="flex flex-col lg:flex-row gap-20 items-center">
            <div className="lg:w-1/2">
              <span className="reveal-item text-[10px] font-black uppercase tracking-[0.3em] text-primary mb-6 block">O PROCESSO</span>
              <h2 className="reveal-item text-balance font-black tracking-[-0.06em] leading-[0.85] mb-12 uppercase text-premium-gradient" style={{ fontSize: 'var(--text-fluid-4xl)' }}>
                A Jornada da <br /><span className="text-primary">Maestria</span>
              </h2>

              <div className="space-y-12">
                {[
                  { step: "01", title: "Absorção", desc: "Teoria de alta densidade apresentada de forma minimalista.", icon: BookOpen },
                  { step: "02", title: "Visualização", desc: "Demonstrações em vídeo com foco em precisão gestual.", icon: LifeBuoy },
                  { step: "03", title: "Simulação", desc: "Ambientes interativos para prática sob pressão cognitiva.", icon: Search },
                ].map((item) => (
                  <div key={item.step} className="reveal-item flex gap-8 group">
                    <span className="text-4xl font-black text-primary/20 transition-colors group-hover:text-primary/60">{item.step}</span>
                    <div>
                      <h4 className="text-2xl font-black tracking-tighter uppercase mb-2">{item.title}</h4>
                      <p className="text-muted-foreground font-medium max-w-sm">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:w-1/2 relative">
              <div className="premium-card aspect-square max-w-md mx-auto overflow-hidden rotate-3 shadow-premium transition-transform hover:rotate-0 duration-700">
                <img 
                  src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=2000" 
                  alt="Training Detail"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="absolute -bottom-10 -left-10 glass-card p-8 rounded-3xl -rotate-6 hidden sm:block shadow-premium">
                <CheckCircle2 className="size-10 text-primary mb-4" />
                <p className="text-2xl font-black">Certificado <br />Válido</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="reveal-section relative mx-auto max-w-7xl px-6 py-[clamp(6rem,15vh,15rem)] sm:px-8 text-center">
        <div className="relative z-10">
          <h2 className="reveal-item text-[var(--text-fluid-hero)] font-black tracking-tighter text-premium-gradient uppercase mb-12">
            Esteja <span className="text-primary italic">Pronto</span>.
          </h2>
          <p className="reveal-item text-[var(--text-fluid-xl)] text-muted-foreground font-medium max-w-2xl mx-auto mb-16">
            A diferença entre o hesitar e o agir com precisão é o seu treinamento.
          </p>

          <div className="reveal-item">
            <Button asChild size="lg" className="h-20 rounded-full px-16 text-xl font-black bg-primary hover:bg-primary/90 shadow-premium transition-transform hover:scale-105 active:scale-95">
              <Link to="/auth" search={{ mode: "signup" }}>INICIAR AGORA</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Premium Footer */}
      <footer className="border-t border-border/40 bg-background py-20">
        <div className="mx-auto max-w-7xl px-6 sm:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start gap-12 mb-20">
            <div className="max-w-sm">
              <Logo />
              <p className="mt-8 text-sm text-muted-foreground font-medium leading-relaxed">
                Elevando o padrão da educação em primeiros socorros através de design sofisticado e rigor científico.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-12">
              <div>
                <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-6">Plataforma</h5>
                <ul className="space-y-4 text-sm font-bold text-muted-foreground">
                  <li><Link to="/modulos" className="hover:text-foreground transition-colors">Metodologia</Link></li>
                  <li><Link to="/consulta" className="hover:text-foreground transition-colors">Unidades</Link></li>
                  <li><Link to="/dashboard" className="hover:text-foreground transition-colors">Dashboard</Link></li>
                </ul>
              </div>
              <div>
                <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-6">Legal</h5>
                <ul className="space-y-4 text-sm font-bold text-muted-foreground">
                  <li>Privacidade</li>
                  <li>Termos</li>
                  <li>Certificação</li>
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
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Phone,
  Play,
  QrCode,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import { LightField, LiquidGlass } from "@/components/landing/LiquidGlass";
import { useCalmMotion } from "@/hooks/use-calm-motion";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 5500;

const EMERGENCY = [
  { number: "192", name: "SAMU" },
  { number: "193", name: "Bombeiros" },
  { number: "190", name: "Polícia" },
];

function CentralVisual() {
  return (
    <div className="grid w-full grid-cols-3 gap-2">
      {EMERGENCY.map((e) => (
        <a
          key={e.number}
          href={`tel:${e.number}`}
          className="flex min-h-24 flex-col items-center justify-center rounded-2xl bg-white/15 text-white outline-none transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white"
        >
          <span className="text-2xl font-extrabold tabular-nums sm:text-3xl">{e.number}</span>
          <span className="text-xs font-semibold sm:text-sm">{e.name}</span>
        </a>
      ))}
    </div>
  );
}

function ModulesVisual({ titles }: { titles: string[] }) {
  return (
    <ol className="w-full space-y-2">
      {titles.slice(0, 4).map((title, i) => (
        <li key={title} className="flex items-center gap-3 text-sm font-semibold sm:text-base">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary">
            {i + 1}
          </span>
          <span className="truncate">{title}</span>
        </li>
      ))}
    </ol>
  );
}

const ANSWERS = [
  { label: "60 a 80", right: false },
  { label: "100 a 120", right: true },
  { label: "140 a 160", right: false },
];

function QuizVisual() {
  const [picked, setPicked] = useState<number | null>(null);
  const right = picked !== null && ANSWERS[picked].right;
  return (
    <div className="w-full">
      <p className="text-sm font-semibold sm:text-base">Quantas compressões por minuto na RCP?</p>
      <div className="mt-2.5 grid grid-cols-3 gap-2">
        {ANSWERS.map((answer, i) => {
          const chosen = picked === i;
          return (
            <button
              key={answer.label}
              type="button"
              aria-pressed={chosen}
              onClick={() => setPicked(i)}
              className={cn(
                "min-h-12 cursor-pointer rounded-xl border border-border bg-card/70 px-1 text-sm font-bold outline-none transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring",
                chosen && answer.right && "border-success bg-success/15",
                chosen && !answer.right && "border-primary bg-primary/10 motion-safe:animate-nudge",
              )}
            >
              {answer.label}
            </button>
          );
        })}
      </div>
      <p className="mt-2.5 flex min-h-6 items-center gap-1.5 text-sm font-medium" aria-live="polite">
        {picked !== null &&
          (right ? (
            <>
              <Check className="size-4 shrink-0 text-success" aria-hidden /> Certo, entre 100 e 120.
            </>
          ) : (
            <>
              <X className="size-4 shrink-0 text-primary" aria-hidden /> Ainda não. Tente outra.
            </>
          ))}
      </p>
    </div>
  );
}

function CertificateVisual() {
  return (
    <div className="flex w-full items-center gap-4 rounded-2xl border border-border bg-card/80 p-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-white">
        <Award className="size-6" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">Certificado de conclusão</p>
        <p className="text-base font-extrabold leading-tight sm:text-lg">Seu nome aqui</p>
      </div>
      <QrCode className="size-12 shrink-0" strokeWidth={1.5} aria-hidden />
    </div>
  );
}

function ScoreVisual({ active }: { active: boolean }) {
  const length = 2 * Math.PI * 42;
  return (
    <div className="flex w-full items-center gap-5">
      <div className="relative grid size-28 shrink-0 place-items-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r="42" fill="none" strokeWidth="9" className="stroke-foreground/10" />
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={length}
            strokeDashoffset={active ? length * 0.15 : length}
            className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-out motion-reduce:transition-none"
          />
        </svg>
        <span className="text-2xl font-extrabold tabular-nums">85%</span>
      </div>
      <p className="text-pretty text-sm font-medium leading-relaxed sm:text-base">
        É a nota mínima no simulado para concluir cada módulo.
      </p>
    </div>
  );
}

interface Slide {
  title: string;
  text: string;
  visual: (active: boolean) => ReactNode;
  cta: ReactNode;
  red?: boolean;
}

function buildSlides(moduleTitles: string[]): Slide[] {
  return [
    {
      title: "Central S.O.S",
      text: "Telefones de emergência e busca por unidades de saúde 24h perto de você.",
      visual: () => <CentralVisual />,
      cta: (
        <Link to="/consulta">
          <Phone /> Abrir Central S.O.S
        </Link>
      ),
      red: true,
    },
    {
      title: "Módulos estruturados",
      text: "Uma trilha linear que guia você por procedimentos complexos com simplicidade.",
      visual: () => <ModulesVisual titles={moduleTitles} />,
      cta: <Link to="/modulos">Ver módulos</Link>,
    },
    {
      title: "Simulados",
      text: "Responda a casos reais e veja na hora o que acertou.",
      visual: () => <QuizVisual />,
      cta: <Link to="/modulos">Escolher um módulo</Link>,
    },
    {
      title: "Certificação",
      text: "Cada certificado tem código e QR Code para qualquer pessoa conferir.",
      visual: () => <CertificateVisual />,
      cta: (
        <Link to="/certificados/validar/$code" params={{ code: "CONSULTA" }}>
          Validar um certificado
        </Link>
      ),
    },
    {
      title: "Análise técnica",
      text: "Acompanhe seu aproveitamento e o tempo de estudo em cada módulo.",
      visual: (active) => <ScoreVisual active={active} />,
      cta: <Link to="/progresso">Ver meu progresso</Link>,
    },
  ];
}

export function FeatureCarousel({ moduleTitles }: { moduleTitles: string[] }) {
  const reduced = useCalmMotion();
  const [api, setApi] = useState<CarouselApi>();
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(true);
  const hovering = useRef(false);
  const slides = buildSlides(moduleTitles);

  // Side cards shrink and fade by how far they are from the centre, including while dragging.
  const applyDepth = useCallback(() => {
    if (!api) return;
    const engine = api.internalEngine();
    const progress = api.scrollProgress();
    api.scrollSnapList().forEach((snap, index) => {
      let distance = snap - progress;
      engine.slideLooper.loopPoints.forEach((point) => {
        const target = point.target();
        if (point.index === index && target !== 0) {
          distance = target < 0 ? snap - (1 + progress) : snap + (1 - progress);
        }
      });
      const away = Math.min(1, Math.abs(distance * slides.length));
      const card = api.slideNodes()[index].firstElementChild as HTMLElement;
      card.style.transform = `scale(${1 - away * 0.08})`;
      card.style.opacity = String(1 - away * 0.35);
    });
  }, [api, slides.length]);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setSelected(api.selectedScrollSnap());
    const stop = () => setPlaying(false);
    onSelect();
    applyDepth();
    api.on("select", onSelect).on("pointerDown", stop).on("slideFocusStart", stop);
    api.on("scroll", applyDepth).on("reInit", applyDepth);
    return () => {
      api.off("select", onSelect).off("pointerDown", stop).off("slideFocusStart", stop);
      api.off("scroll", applyDepth).off("reInit", applyDepth);
    };
  }, [api, applyDepth]);

  const autoplay = playing && !reduced;
  useEffect(() => {
    if (!api || !autoplay) return;
    const timer = setInterval(() => {
      if (!hovering.current && !document.hidden) api.scrollNext();
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [api, autoplay]);

  function go(move: (api: NonNullable<CarouselApi>) => void) {
    setPlaying(false);
    if (api) move(api);
  }

  return (
    <section className="relative py-[var(--space-section)]" aria-labelledby="capacidades-title">
      <LightField className="opacity-70 dark:opacity-40" />
      <div className="relative mx-auto flex max-w-6xl items-end justify-between gap-6 px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2
            id="capacidades-title"
            className="text-balance text-[length:var(--text-fluid-2xl)] font-extrabold leading-tight"
          >
            Capacidades de elite
          </h2>
          <p className="mt-3 text-pretty text-[length:var(--text-fluid-base)] leading-relaxed text-muted-foreground">
            Desenvolvido para profissionais e cidadãos que exigem o melhor em formação técnica.
          </p>
        </div>
      </div>

      <Carousel
        setApi={setApi}
        opts={{ align: "center", loop: true }}
        aria-label="Recursos da plataforma"
        className="mt-6 sm:mt-8"
        onPointerEnter={() => (hovering.current = true)}
        onPointerLeave={() => (hovering.current = false)}
      >
        <CarouselContent className="ml-0 py-5">
          {slides.map((slide, i) => (
            <CarouselItem
              key={slide.title}
              aria-label={`${i + 1} de ${slides.length}: ${slide.title}`}
              className="basis-[88%] px-1.5 sm:basis-[440px] sm:px-2.5 lg:basis-[500px]"
            >
              <LiquidGlass
                className={cn(
                  "flex h-full flex-col rounded-3xl p-5 sm:p-7",
                  slide.red && "bg-primary !bg-none text-white before:opacity-25 after:opacity-40",
                )}
              >
                <div className="flex min-h-40 items-center sm:min-h-44">
                  {slide.visual(selected === i)}
                </div>
                <h3 className="mt-5 text-xl font-bold sm:text-2xl">{slide.title}</h3>
                <p
                  className={cn(
                    "mb-5 mt-1.5 text-pretty leading-relaxed",
                    slide.red ? "text-white/90" : "text-muted-foreground",
                  )}
                >
                  {slide.text}
                </p>
                <Button
                  asChild
                  variant="outline"
                  className={cn(
                    "mt-auto w-full",
                    slide.red &&
                      "border-transparent bg-white text-[#b71c1c] hover:bg-white/90 hover:text-[#b71c1c] dark:bg-white",
                  )}
                >
                  {slide.cta}
                </Button>
              </LiquidGlass>
            </CarouselItem>
          ))}
        </CarouselContent>

        <div className="mt-1 flex justify-center px-4">
          <LiquidGlass className="flex items-center rounded-full p-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Cartão anterior"
              onClick={() => go((a) => a.scrollPrev())}
            >
              <ChevronLeft />
            </Button>
            {slides.map((slide, i) => (
              <button
                key={slide.title}
                type="button"
                aria-label={`Ir para ${slide.title}`}
                aria-current={selected === i || undefined}
                onClick={() => go((a) => a.scrollTo(i))}
                className="grid h-11 w-6 cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    "h-2 rounded-full transition-[width,background-color] duration-300",
                    selected === i ? "w-5 bg-primary" : "w-2 bg-foreground/30",
                  )}
                />
              </button>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Próximo cartão"
              onClick={() => go((a) => a.scrollNext())}
            >
              <ChevronRight />
            </Button>
            {!reduced && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={playing ? "Pausar a troca automática" : "Retomar a troca automática"}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? <Pause /> : <Play />}
              </Button>
            )}
          </LiquidGlass>
        </div>
      </Carousel>
    </section>
  );
}

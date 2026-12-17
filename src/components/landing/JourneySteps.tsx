import { useCallback, useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { useCalmMotion } from "@/hooks/use-calm-motion";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    title: "Assista",
    desc: "Cada aula começa com um vídeo que mostra o procedimento passo a passo.",
    image: "/images/jornada-visualizacao.webp",
    alt: "Pessoa assistindo a um vídeo no computador enquanto anota",
  },
  {
    title: "Pratique",
    desc: "Depois do vídeo, uma atividade ajuda a fixar o que você viu.",
    image: "/images/jornada-simulacao.webp",
    alt: "Mãos fazendo compressões torácicas em um manequim de treinamento",
  },
  {
    title: "Faça o simulado",
    desc: "Acerte 85% do simulado do módulo e receba um certificado com QR Code.",
    image: "/images/jornada-absorcao.webp",
    alt: "Estudante fazendo anotações em um caderno ao lado do notebook",
  },
];

function StepLine({ travelled, index }: { travelled: MotionValue<number>; index: number }) {
  const scaleY = useTransform(travelled, [index, index + 1], [0, 1]);
  return (
    <span
      className="absolute -bottom-1 left-[27px] top-[3.25rem] w-0.5 overflow-hidden rounded-full bg-border sm:left-[31px]"
      aria-hidden
    >
      <motion.span className="block h-full origin-top bg-primary" style={{ scaleY }} />
    </span>
  );
}

/**
 * The section holds still while the reader scrolls: the path draws itself, each number lights up
 * when it is reached and the photo follows. Swiping the photo or choosing a step moves the page to
 * that point, so scroll stays the single source of truth. On very short screens, or with reduced
 * motion, nothing is pinned (see the `pinned` variant) and the steps work as a plain carousel.
 */
export function JourneySteps() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reduced = useCalmMotion();
  const [api, setApi] = useState<CarouselApi>();
  const [selected, setSelected] = useState(0);
  const selectedRef = useRef(0);

  /** Distance along the path, in steps. */
  const travelled = useMotionValue(0);
  const smoothTravelled = useSpring(travelled, { stiffness: 140, damping: 28 });

  const isPinned = () =>
    !!stageRef.current && getComputedStyle(stageRef.current).position === "sticky";

  const reach = useCallback(
    (distance: number) => {
      travelled.set(distance);
      selectedRef.current = Math.min(STEPS.length - 1, Math.floor(distance));
      setSelected(selectedRef.current);
    },
    [travelled],
  );

  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (isPinned()) reach(v * STEPS.length);
  });

  const goTo = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track || !isPinned()) return reach(index);
      const start = track.getBoundingClientRect().top + window.scrollY;
      const distance = track.offsetHeight - window.innerHeight;
      // Slightly past the point where the step lights up.
      const top = start + (distance * (index + 0.2)) / STEPS.length;
      window.scrollTo({ top, behavior: "smooth" });
    },
    [reach],
  );

  useEffect(() => {
    api?.scrollTo(selected, reduced);
  }, [api, selected, reduced]);

  useEffect(() => {
    if (!api) return;
    // The page only ever moves the photo to the current step, so anything else is the visitor.
    const onSelect = () => {
      const index = api.selectedScrollSnap();
      if (index !== selectedRef.current) goTo(index);
    };
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api, goTo]);

  return (
    <section
      ref={trackRef}
      className="border-y border-border bg-surface/60 pinned:h-[260svh]"
      aria-labelledby="jornada-title"
    >
      <div
        ref={stageRef}
        className="section-y pinned:sticky pinned:top-0 pinned:flex pinned:h-svh pinned:items-center pinned:pb-4 pinned:pt-20"
      >
        <Carousel
          setApi={setApi}
          aria-labelledby="jornada-title"
          className="mx-auto grid w-full max-w-6xl gap-x-16 gap-y-4 px-4 sm:gap-y-6 sm:px-6 lg:grid-cols-2 lg:content-center"
        >
          <h2
            id="jornada-title"
            className="text-balance text-[length:var(--text-fluid-2xl)] font-extrabold leading-tight lg:self-end"
          >
            Como funciona
          </h2>

          <div className="min-w-0 self-center overflow-hidden rounded-3xl lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <CarouselContent className="ml-0 cursor-grab active:cursor-grabbing">
              {STEPS.map((step, i) => (
                <CarouselItem
                  key={step.title}
                  aria-label={`${i + 1} de ${STEPS.length}: ${step.title}`}
                  className="pl-0"
                >
                  <img
                    src={step.image}
                    alt={step.alt}
                    width={960}
                    height={720}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="aspect-[16/10] max-h-[38svh] w-full object-cover lg:aspect-[4/3] lg:max-h-[70svh]"
                  />
                </CarouselItem>
              ))}
            </CarouselContent>
          </div>

          <ol className="-mx-2 sm:-mx-3">
            {STEPS.map((step, i) => {
              const current = selected === i;
              return (
                <li key={step.title} className="relative">
                  {i < STEPS.length - 1 && (
                    <StepLine travelled={reduced ? travelled : smoothTravelled} index={i} />
                  )}
                  <button
                    type="button"
                    aria-current={current ? "step" : undefined}
                    onClick={() => goTo(i)}
                    className="flex w-full cursor-pointer gap-4 rounded-2xl p-2 text-left outline-none transition-colors hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring sm:px-3 lg:pb-6"
                  >
                    <span
                      className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-full font-bold transition-[background-color,color,box-shadow] duration-300",
                        i <= selected
                          ? "bg-primary text-white"
                          : "bg-card text-muted-foreground shadow-[inset_0_0_0_2px_var(--border)]",
                        current && "shadow-[0_0_0_5px_rgb(211_47_47/0.14)]",
                      )}
                      aria-hidden
                    >
                      {i + 1}
                    </span>
                    <span className="pt-1.5">
                      <span
                        className={cn(
                          "block text-lg font-bold transition-colors duration-300",
                          current && "text-primary",
                        )}
                      >
                        {step.title}
                      </span>
                      {/* Phones open one description at a time, so the whole scene fits the screen. */}
                      <span
                        className={cn(
                          "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                          !current && "pinned:max-lg:grid-rows-[0fr] pinned:max-lg:opacity-0",
                        )}
                      >
                        <span className="overflow-hidden">
                          <span className="block pt-1 text-pretty leading-relaxed text-muted-foreground">
                            {step.desc}
                          </span>
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </Carousel>
      </div>
    </section>
  );
}

import { useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { LiquidGlass } from "@/components/landing/LiquidGlass";
import { useCalmMotion } from "@/hooks/use-calm-motion";
import { cn } from "@/lib/utils";

const STEPS = [
  { title: "Absorção", desc: "Teoria de alta densidade apresentada de forma minimalista." },
  { title: "Visualização", desc: "Demonstrações em vídeo com foco em precisão gestual." },
  { title: "Simulação", desc: "Ambientes interativos para prática sob pressão cognitiva." },
];

function StepLine({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const gaps = STEPS.length - 1;
  const scaleY = useTransform(progress, [index / gaps, (index + 1) / gaps], [0, 1]);
  return (
    <span
      className="absolute bottom-1 left-[19px] top-11 w-0.5 overflow-hidden rounded-full bg-border"
      aria-hidden
    >
      <motion.span className="block h-full origin-top bg-primary" style={{ scaleY }} />
    </span>
  );
}

/** The path draws itself as the reader scrolls, and each number lights up when it is reached. */
export function JourneySteps() {
  const listRef = useRef<HTMLOListElement>(null);
  const photoRef = useRef<HTMLElement>(null);
  const reduced = useCalmMotion();
  const [reached, setReached] = useState(0);

  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 70%", "end 55%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28 });
  useMotionValueEvent(scrollYProgress, "change", (v) =>
    setReached(Math.floor(v * (STEPS.length - 1) + 0.02)),
  );

  const { scrollYProgress: photoProgress } = useScroll({
    target: photoRef,
    offset: ["start end", "end start"],
  });
  const photoY = useTransform(photoProgress, [0, 1], ["-6%", "6%"]);

  return (
    <section className="section-y border-y border-border bg-surface/60">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="text-balance text-[length:var(--text-fluid-2xl)] font-extrabold leading-tight">
            A jornada da maestria
          </h2>
          <ol ref={listRef} className="mt-6 sm:mt-8">
            {STEPS.map((step, i) => {
              const lit = reduced || i <= reached;
              return (
                <li key={step.title} className="relative flex gap-4 pb-8 last:pb-0">
                  {i < STEPS.length - 1 && <StepLine progress={progress} index={i} />}
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-full font-bold transition-[background-color,color,box-shadow] duration-300",
                      lit
                        ? "bg-primary text-white shadow-[0_0_0_5px_rgb(211_47_47/0.14)]"
                        : "bg-card text-muted-foreground shadow-[inset_0_0_0_2px_var(--border)]",
                    )}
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
              );
            })}
          </ol>
        </div>

        <figure ref={photoRef} className="relative overflow-hidden rounded-3xl">
          <div className="aspect-[4/3] w-full overflow-hidden">
            <motion.img
              src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=900"
              alt="Treinamento prático de primeiros socorros"
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
              style={{ scale: 1.14, y: reduced ? 0 : photoY }}
            />
          </div>
          <LiquidGlass refract className="!absolute bottom-3 left-3 rounded-full bg-white/25 dark:bg-black/70 sm:bottom-4 sm:left-4">
            <figcaption className="flex min-h-11 items-center gap-2 px-4 text-sm font-semibold">
              <CheckCircle2 className="size-4 text-success" aria-hidden />
              Certificado verificável
            </figcaption>
          </LiquidGlass>
        </figure>
      </div>
    </section>
  );
}

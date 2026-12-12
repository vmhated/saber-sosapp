import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useInView } from "framer-motion";
import { ArrowRight, Heart, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LiquidGlass } from "@/components/landing/LiquidGlass";
import {
  TARGET_RATE,
  addBeat,
  beatsPerMinute,
  rateStatus,
  scalePosition,
  type RateStatus,
} from "@/lib/cpr-rhythm";
import { useCalmMotion } from "@/hooks/use-calm-motion";
import { cn } from "@/lib/utils";

const TRACE_SECONDS = 4;
const GOAL = 12;

const ADVICE: Record<RateStatus, string> = {
  slow: "Devagar demais. Acelere um pouco.",
  good: "No ritmo certo. Continue assim.",
  fast: "Rápido demais. Segure um pouco.",
};

const bump = (t: number, centre: number, width: number) => Math.exp(-(((t - centre) / width) ** 2));

/** Height of the trace `t` milliseconds after a tap: a sharp spike, then a soft wave. */
function pulseShape(t: number): number {
  return (
    bump(t, 40, 13) - 0.16 * bump(t, 12, 11) - 0.32 * bump(t, 72, 14) + 0.2 * bump(t, 230, 48)
  );
}

/** Monitor line that stays flat until the visitor taps. Runs only while it is on screen. */
function PulseTrace({ beats, running }: { beats: React.RefObject<number[]>; running: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!running || !canvas || !ctx) return;
    let frame = 0;

    const draw = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio);
      if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const now = performance.now();
      const msPerPixel = (TRACE_SECONDS * 1000) / width;
      beats.current = beats.current.filter((b) => now - b < TRACE_SECONDS * 1000 + 600);

      const fade = ctx.createLinearGradient(0, 0, width, 0);
      // Side by side with the text on wide screens, the line only starts past it.
      const start = width >= 900 ? 0.46 : 0;
      fade.addColorStop(start, "rgba(255, 107, 102, 0)");
      fade.addColorStop(start + (1 - start) * 0.4, "rgba(255, 107, 102, 0.6)");
      fade.addColorStop(1, "rgba(255, 150, 145, 1)");
      ctx.strokeStyle = fade;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (let x = 0; x <= width; x += 1.5) {
        const at = now - (width - x) * msPerPixel;
        let y = 0;
        for (const beat of beats.current) {
          const t = at - beat;
          if (t > -60 && t < 420) y += pulseShape(t);
        }
        ctx.lineTo(x, height * 0.62 - y * height * 0.52);
      }
      ctx.stroke();
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [beats, running]);

  return <canvas ref={ref} className="h-full w-full" aria-hidden />;
}

export function RhythmTrainer() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { margin: "80px" });
  const reduced = useCalmMotion();

  const tapTimes = useRef<number[]>([]);
  const traceBeats = useRef<number[]>([]);
  const [bpm, setBpm] = useState<number | null>(null);
  const [onRhythm, setOnRhythm] = useState(0);
  const [tapped, setTapped] = useState(false);
  const [ripples, setRipples] = useState<number[]>([]);
  const [guide, setGuide] = useState(false);

  const status = bpm === null ? null : rateStatus(bpm);
  const mastered = onRhythm >= GOAL;

  function tap() {
    const now = performance.now();
    const previous = tapTimes.current;
    const next = addBeat(previous, now);
    if (next === previous) return;
    tapTimes.current = next;
    traceBeats.current.push(now);
    const rate = beatsPerMinute(next);
    setTapped(true);
    setBpm(rate);
    setOnRhythm((count) => (rate !== null && rateStatus(rate) === "good" ? count + 1 : 0));
    setRipples((list) => [...list.slice(-3), now]);
  }

  // Taps count on press, not on release, or the measured rhythm would lag behind the finger.
  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (!e.repeat) tap();
  }

  // Screen readers activate with a click that has no pointer press before it.
  function onClick(e: MouseEvent) {
    if (e.detail === 0) tap();
  }

  const message = mastered
    ? "Você manteve o ritmo da RCP."
    : status
      ? ADVICE[status]
      : tapped
        ? "Continue tocando para medir o ritmo."
        : "Toque no coração para começar.";

  return (
    <section ref={sectionRef} aria-labelledby="ritmo-title" className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="dark relative isolate overflow-hidden rounded-3xl bg-[#160708] text-foreground">
        <div
          className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_75%_45%,rgb(211_47_47/0.5),transparent_55%),radial-gradient(circle_at_10%_110%,rgb(255_112_67/0.28),transparent_50%)]"
          aria-hidden
        />
        <div className="absolute inset-x-0 top-[38%] -z-10 h-40 lg:top-1/2 lg:h-56 lg:-translate-y-1/2" aria-hidden>
          {!reduced && <PulseTrace beats={traceBeats} running={inView} />}
        </div>

        <div className="grid items-center gap-8 px-5 py-9 sm:px-10 sm:py-14 lg:grid-cols-2 lg:gap-14 lg:px-14">
          <div>
            <h2
              id="ritmo-title"
              className="text-balance text-[length:var(--text-fluid-3xl)] font-extrabold leading-[1.08]"
            >
              Você acertaria o ritmo da RCP?
            </h2>
            <p className="mt-4 max-w-md text-pretty text-[length:var(--text-fluid-lg)] leading-relaxed text-white/80">
              As compressões precisam ficar entre {TARGET_RATE.min} e {TARGET_RATE.max} por minuto.
              Toque no coração como se estivesse comprimindo o peito da vítima.
            </p>
            <Button
              type="button"
              variant="ghost"
              aria-pressed={guide}
              onClick={() => setGuide((g) => !g)}
              className="mt-5 border border-white/25 text-white hover:bg-white/10 hover:text-white"
            >
              {guide ? <Pause /> : <Play />}
              {guide ? "Parar o guia" : "Ver o ritmo certo"}
            </Button>
          </div>

          <div className="flex flex-col items-center gap-7">
            <div className="relative grid size-40 place-items-center sm:size-48">
              {guide && (
                <span
                  className="absolute inset-0 animate-cpr-guide rounded-full border-4 border-white/80"
                  aria-hidden
                />
              )}
              {!reduced &&
                ripples.map((id) => (
                  <span
                    key={id}
                    className="pointer-events-none absolute inset-0 animate-ripple rounded-full bg-[radial-gradient(closest-side,transparent_55%,rgb(255_107_102/0.8))]"
                    aria-hidden
                  />
                ))}
              <motion.button
                type="button"
                aria-label="Comprimir no ritmo da RCP"
                onPointerDown={(e) => e.button === 0 && tap()}
                onKeyDown={onKeyDown}
                onClick={onClick}
                whileTap={{ scale: 0.88 }}
                transition={{ type: "spring", stiffness: 700, damping: 22 }}
                className="liquid-glass grid size-full cursor-pointer touch-manipulation select-none place-items-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-white/60"
              >
                <Heart className="size-16 fill-[#ff5a54] text-[#ff5a54] sm:size-20" aria-hidden />
              </motion.button>
            </div>

            <LiquidGlass className="w-full max-w-md rounded-2xl px-5 py-4">
              <p className="flex items-baseline justify-between gap-3">
                <span className="text-sm text-white/80">Seu ritmo</span>
                <span className="text-sm text-white/80">
                  <strong className="text-3xl font-extrabold tabular-nums text-white">
                    {bpm ?? "--"}
                  </strong>{" "}
                  por minuto
                </span>
              </p>
              <div className="relative mt-3 h-3 rounded-full bg-white/15" aria-hidden>
                <div className="absolute inset-y-0 left-[40%] w-[20%] rounded-full bg-[#4ade80]/70" />
                <motion.span
                  className={cn(
                    "absolute -top-1 -ml-2.5 size-5 rounded-full border-2 border-[#160708] bg-white shadow-lg transition-opacity",
                    bpm === null && "opacity-0",
                  )}
                  initial={false}
                  animate={{ left: `${scalePosition(bpm ?? 60) * 100}%` }}
                  transition={{ type: "spring", stiffness: 260, damping: 24 }}
                />
              </div>
              <div className="relative mt-2 h-4 text-xs tabular-nums text-white/75" aria-hidden>
                <span className="absolute left-[40%] -translate-x-1/2">{TARGET_RATE.min}</span>
                <span className="absolute left-[60%] -translate-x-1/2">{TARGET_RATE.max}</span>
              </div>
              <p
                className={cn(
                  "mt-2 min-h-6 text-pretty font-semibold",
                  status === "good" || mastered ? "text-[#86efac]" : "text-white",
                )}
                aria-live="polite"
              >
                {message}
              </p>
              {mastered && (
                <Button
                  asChild
                  className="mt-3 w-full bg-white text-[#b71c1c] hover:bg-white/90 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95"
                >
                  <Link to="/modulos">
                    Aprender a técnica completa <ArrowRight />
                  </Link>
                </Button>
              )}
            </LiquidGlass>
          </div>
        </div>

        <p className="px-5 pb-5 text-center text-sm text-white/75 sm:px-10">
          Exercício de ritmo, não substitui o treinamento. Em uma emergência, ligue{" "}
          <a
            href="tel:192"
            className="inline-flex min-h-11 items-center px-1 font-bold text-white underline underline-offset-4"
          >
            192
          </a>
        </p>
      </div>
    </section>
  );
}

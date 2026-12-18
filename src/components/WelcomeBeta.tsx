import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, Mail, ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useCalmMotion } from "@/hooks/use-calm-motion";
import { LogoMark } from "@/components/LogoMark";
import { Button } from "@/components/ui/button";

/**
 * One-time welcome shown to a signed-in person during the beta. It appears once per account on this
 * device and never again after the deadline — no backend flag to flip, it simply switches itself off.
 */

// When the beta welcome stops appearing for everyone. Pinned to Ceará time (UTC-3, no DST).
const DEADLINE = new Date("2026-12-18T17:00:00-03:00").getTime();

const REPORT_EMAIL = "victor.gomes51@aluno.ce.gov.br";

const PREVIEW_EVENT = "sos:welcome-beta-preview";

/** Replays the welcome animation on demand (used by a Super Admin). Safe to call from anywhere. */
export function previewWelcomeBeta(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(PREVIEW_EVENT));
}

// Bump the version to show the message again to people who already dismissed it.
const storageKey = (userId: string) => `sos-welcome-beta:v1:${userId}`;

function hasSeen(userId: string): boolean {
  try {
    return localStorage.getItem(storageKey(userId)) === "1";
  } catch {
    return false;
  }
}

function markSeen(userId: string): void {
  try {
    localStorage.setItem(storageKey(userId), "1");
  } catch {
    // Private mode or full storage: the message may simply appear again next time.
  }
}

/** A short, warm chime (C–E–G–C). Returns the context so the caller can tell if it actually started. */
function playChime(): AudioContext | null {
  try {
    const Ctx: typeof AudioContext | undefined =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    if (ctx.state === "suspended") void ctx.resume();
    const start = ctx.currentTime + 0.02;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      const t = start + i * 0.12;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    });
    window.setTimeout(() => void ctx.close().catch(() => undefined), 1400);
    return ctx;
  } catch {
    return null;
  }
}

const CONFETTI_COLORS = ["#f0524e", "#fbbf24", "#34d399", "#60a5fa", "#c084fc", "#fb923c"];

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 56 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        duration: 1.8 + Math.random() * 1.6,
        drift: (Math.random() - 0.5) * 140,
        rotate: Math.random() * 720 - 360,
        size: 6 + Math.random() * 8,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: Math.random() > 0.5,
      })),
    [],
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-[61] overflow-hidden" aria-hidden>
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute top-0"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.3,
            backgroundColor: p.color,
            borderRadius: p.round ? "9999px" : "2px",
          }}
          initial={{ y: "-12vh", x: 0, opacity: 1, rotate: 0 }}
          animate={{ y: "112vh", x: p.drift, opacity: [1, 1, 0.9, 0], rotate: p.rotate }}
          transition={{ duration: p.duration, delay: p.delay, ease: "easeIn" }}
        />
      ))}
    </div>
  );
}

export function WelcomeBeta() {
  const { user } = useAuth();
  const calm = useCalmMotion();
  const [open, setOpen] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const chimeDoneRef = useRef(false);
  const previewRef = useRef(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const userId = user?.id ?? null;

  // Decide whether to greet this person. Client-only (the layout is ssr:false), but guarded anyway.
  useEffect(() => {
    if (!userId || typeof window === "undefined") return;
    if (Date.now() > DEADLINE) return;
    if (hasSeen(userId)) return;
    setOpen(true);
  }, [userId]);

  // A Super Admin can replay the animation on demand. A preview never touches the "seen" flag,
  // so it can be shown again and again — and it ignores the deadline.
  useEffect(() => {
    const onPreview = () => {
      previewRef.current = true;
      chimeDoneRef.current = false;
      setOpen(true);
    };
    window.addEventListener(PREVIEW_EVENT, onPreview);
    return () => window.removeEventListener(PREVIEW_EVENT, onPreview);
  }, []);

  const dismiss = () => {
    if (userId && !previewRef.current) markSeen(userId);
    previewRef.current = false;
    setOpen(false);
  };

  // Visual + sound once the greeting is on screen.
  useEffect(() => {
    if (!open) return;

    let confettiTimer: number | undefined;
    if (!calm) {
      setConfetti(true);
      confettiTimer = window.setTimeout(() => setConfetti(false), 3600);
    }

    closeRef.current?.focus();

    // Try to chime now; if the browser blocks autoplay, the first gesture plays it instead.
    const fire = () => {
      if (chimeDoneRef.current) return;
      const ctx = playChime();
      if (ctx && ctx.state === "running") {
        chimeDoneRef.current = true;
        document.removeEventListener("pointerdown", fire);
        document.removeEventListener("keydown", fire);
      }
    };
    fire();
    if (!chimeDoneRef.current) {
      document.addEventListener("pointerdown", fire);
      document.addEventListener("keydown", fire);
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", fire);
      document.removeEventListener("keydown", fire);
      if (confettiTimer !== undefined) window.clearTimeout(confettiTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const easeOutBack = [0.34, 1.4, 0.64, 1] as const;

  return (
    <AnimatePresence>
      {confetti && !calm && <Confetti />}

      <motion.div
        className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-background/70 p-4 backdrop-blur-sm"
        style={{
          paddingTop: "max(1rem, env(safe-area-inset-top))",
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={dismiss}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-beta-title"
        aria-describedby="welcome-beta-desc"
      >
        <motion.div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card shadow-2xl"
          initial={calm ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={calm ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 8 }}
          transition={{ duration: calm ? 0.2 : 0.45, ease: easeOutBack }}
        >
          {/* Brand header band */}
          <div className="relative isolate overflow-hidden bg-primary px-6 pb-8 pt-7 text-center text-white">
            <div
              className="absolute -right-1/4 -top-1/2 -z-10 aspect-square w-full rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/0.28),transparent)]"
              aria-hidden
            />
            <motion.div
              className="mx-auto grid size-16 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/30 backdrop-blur-sm"
              initial={calm ? false : { scale: 0.6, rotate: -8, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ duration: 0.5, ease: easeOutBack, delay: 0.05 }}
            >
              <LogoMark className="h-8 w-10 text-white" />
            </motion.div>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider ring-1 ring-white/25">
              <Sparkles className="size-3.5" /> Versão beta · 2024–2026
            </span>
          </div>

          {/* Body */}
          <div className="px-6 py-6 text-center sm:px-8">
            <h2
              id="welcome-beta-title"
              className="text-balance text-xl font-extrabold leading-tight text-foreground sm:text-2xl"
            >
              Bem-vindo ao Projeto Social de Informática
            </h2>
            <p
              id="welcome-beta-desc"
              className="mx-auto mt-3 max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground"
            >
              Que bom ter você aqui! O S.O.S Saber está em fase de testes. Se encontrar qualquer
              problema, conte para a gente — a sua ajuda deixa a plataforma melhor para todo mundo.
            </p>

            <a
              href={`mailto:${REPORT_EMAIL}?subject=${encodeURIComponent("Relato — S.O.S Saber (beta)")}`}
              className="mt-5 flex items-center justify-center gap-2 rounded-2xl border border-border bg-muted/40 px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <Mail className="size-4 shrink-0 text-primary" />
              <span className="break-all">{REPORT_EMAIL}</span>
            </a>

            <Button ref={closeRef} size="lg" onClick={dismiss} className="mt-5 w-full">
              Começar <ArrowRight />
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

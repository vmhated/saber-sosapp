import type { PointerEvent } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useCalmMotion } from "@/hooks/use-calm-motion";
import { LightField, LiquidGlass } from "@/components/landing/LiquidGlass";

export const HERO_IMAGE = "/images/hero-doctor.webp";

const SPRING = { stiffness: 120, damping: 18, mass: 0.6 };

/** The instructor leans towards the pointer while the light behind moves the other way. */
export function HeroStage({ facts }: { facts: { value: string; label: string }[] }) {
  const reduced = useCalmMotion();
  const px = useSpring(useMotionValue(0), SPRING);
  const py = useSpring(useMotionValue(0), SPRING);
  const personX = useTransform(px, [-0.5, 0.5], [-14, 14]);
  const personY = useTransform(py, [-0.5, 0.5], [-6, 6]);
  const lightX = useTransform(px, [-0.5, 0.5], [30, -30]);
  const lightY = useTransform(py, [-0.5, 0.5], [20, -20]);

  function track(e: PointerEvent<HTMLDivElement>) {
    if (reduced || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - box.left) / box.width - 0.5);
    py.set((e.clientY - box.top) / box.height - 0.5);
  }

  function settle() {
    px.set(0);
    py.set(0);
  }

  return (
    <div
      className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl bg-gradient-to-b from-primary/15 to-primary/5 lg:max-w-none"
      onPointerMove={track}
      onPointerLeave={settle}
    >
      <motion.div className="absolute inset-[-8%]" style={{ x: lightX, y: lightY }}>
        <LightField />
      </motion.div>

      <motion.div className="relative px-4 pt-6" style={{ x: personX, y: personY }}>
        <img
          src={HERO_IMAGE}
          alt="Ilustração de um instrutor de primeiros socorros de jaleco e estetoscópio"
          width={860}
          height={853}
          fetchPriority="high"
          decoding="async"
          // On wide screens the text is on the left, so he points at it.
          className="mx-auto h-auto w-full max-w-md lg:-scale-x-100"
        />
      </motion.div>

      <LiquidGlass
        refract
        className="!absolute inset-x-3 bottom-3 rounded-2xl bg-white/25 dark:bg-black/70 sm:inset-x-4 sm:bottom-4"
      >
        <dl className="grid grid-cols-3 py-3 sm:py-4">
          {facts.map((fact) => (
            <div key={fact.label} className="flex min-w-0 flex-col-reverse justify-end px-2 sm:px-5">
              <dt className="text-xs font-medium leading-snug text-foreground/80 sm:text-sm">
                {fact.label}
              </dt>
              <dd className="whitespace-nowrap text-[clamp(1rem,5vw,1.125rem)] font-extrabold tracking-tight sm:text-2xl">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </LiquidGlass>
    </div>
  );
}

import type { ReactNode } from "react";
import type { AchievementKey } from "@/lib/gamification";
import { cn } from "@/lib/utils";

/** Scalloped rim of the same notary seal the certificate validation uses. */
const RIM =
  Array.from({ length: 40 }, (_, i) => {
    const angle = (i / 40) * 2 * Math.PI - Math.PI / 2;
    const radius = i % 2 ? 21 : 23;
    const x = (24 + radius * Math.cos(angle)).toFixed(2);
    const y = (24 + radius * Math.sin(angle)).toFixed(2);
    return `${i ? "L" : "M"}${x} ${y}`;
  }).join("") + "Z";

const star = (cx: number, cy: number, outer: number, inner: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * 2 * Math.PI - Math.PI / 2;
    const r = i % 2 ? inner : outer;
    return `${i ? "L" : "M"}${(cx + r * Math.cos(angle)).toFixed(2)} ${(cy + r * Math.sin(angle)).toFixed(2)}`;
  }).join("") + "Z";

const FLAME =
  "M24 33c-4 0-6.5-2.6-6.5-6 0-4 3.5-5.5 3.5-9.5 2.5 1.5 4 3.5 4 5.5 1-1 1.5-2.5 1.5-3.5 2.5 2 4 4.5 4 7.5 0 3.4-2.5 6-6.5 6z";

/** One hand-drawn glyph per achievement, in a 48×48 box, inside the seal. */
const GLYPHS: Record<AchievementKey, ReactNode> = {
  first_lesson: (
    <path d="M24 18v14M24 18c-3-2-6-2-9-1v14c3-1 6-1 9 1M24 18c3-2 6-2 9-1v14c-3-1-6-1-9 1" />
  ),
  first_module: (
    <>
      <path d="M17 16h12a2 2 0 0 1 2 2v14H19a2 2 0 0 1-2-2z" />
      <path d="M25 16v8l-2.5-2-2.5 2v-8" />
    </>
  ),
  first_try: (
    <>
      <circle cx="22" cy="26" r="6.5" />
      <circle cx="22" cy="26" r="2.5" />
      <path d="M22 26l9-9M27 17h4v4" />
    </>
  ),
  high_score: <path d={star(24, 24.5, 8.5, 3.6)} />,
  perfect_score: (
    <>
      <circle cx="24" cy="24" r="9.5" />
      <path d={star(24, 24.5, 6, 2.6)} />
    </>
  ),
  certified_student: (
    <>
      <circle cx="24" cy="21" r="5.5" />
      <path d="M20.5 25.5l-2 7.5 5.5-3 5.5 3-2-7.5" />
    </>
  ),
  study_streak: <path d={FLAME} />,
  week_streak: (
    <>
      <path d={FLAME} transform="translate(4.8 2) scale(0.8)" />
      <path d="M16.5 35h1.6M19.5 35h1.6M22.5 35h1.6M25.5 35h1.6M28.5 35h1.6M31.5 35h0.1" />
    </>
  ),
  study_hours: (
    <>
      <circle cx="24" cy="24" r="8.5" />
      <path d="M24 19v5l3.5 2" />
    </>
  ),
  halfway: (
    <>
      <circle cx="24" cy="24" r="8.5" />
      <path d="M24 15.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
    </>
  ),
  final_master: (
    <>
      <path d="M22 14.5h4v4h4v4h-4v4h-4v-4h-4v-4h4z" />
      <path d="M14.5 31.5h5l1.5-3 2 6 2-8 1.5 5h7" />
    </>
  ),
};

interface AchievementBadgeProps {
  achievementKey: AchievementKey;
  unlocked: boolean;
  size?: number;
  className?: string;
}

/** The achievement's emblem: a filled seal when earned, a dashed outline while locked. */
export function AchievementBadge({
  achievementKey,
  unlocked,
  size = 44,
  className,
}: AchievementBadgeProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden
      data-badge={achievementKey}
      data-state={unlocked ? "unlocked" : "locked"}
      className={cn("shrink-0", unlocked ? "text-primary" : "text-muted-foreground/60", className)}
    >
      {unlocked ? (
        <>
          <path d={RIM} fill="currentColor" />
          <circle cx="24" cy="24" r="17.5" fill="none" stroke="#fff" strokeOpacity="0.45" />
        </>
      ) : (
        <path d={RIM} fill="none" stroke="currentColor" strokeWidth="1.25" strokeDasharray="3 3" />
      )}
      <g
        data-glyph
        fill="none"
        stroke={unlocked ? "#fff" : "currentColor"}
        color={unlocked ? "#fff" : undefined}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {GLYPHS[achievementKey]}
      </g>
    </svg>
  );
}

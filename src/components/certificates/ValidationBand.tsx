import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ecgPath } from "./CertificateSheet";
import type { ValidationStatus } from "./ValidationResult";

const WIDTH = 2400;
const BASELINE = 74;
const steadyBeats = Array.from({ length: 12 }, (_, i) => 40 + i * 200);
const steady = ecgPath(WIDTH, BASELINE, steadyBeats);
// Centered, so narrow screens, which only show the middle, see the moment the beat stops.
const stopped = ecgPath(WIDTH, BASELINE, [440, 640, 840, 1040]);
const flat = `M0 ${BASELINE} L${WIDTH} ${BASELINE}`;

const TRACE: Record<ValidationStatus, { d: string; dashed?: boolean }> = {
  idle: { d: steady },
  loading: { d: steady },
  valid: { d: steady },
  revoked: { d: stopped },
  // A demonstration proves nothing, so it gets no signal either.
  demo: { d: flat, dashed: true },
  missing: { d: flat, dashed: true },
  failed: { d: flat, dashed: true },
};

/**
 * The ECG paper the certificates are printed on. Its trace answers before the text does: a steady
 * beat when valid, a beat that stops when revoked, no signal when there is nothing to confirm.
 */
export function ValidationBand({
  status,
  children,
}: {
  status: ValidationStatus;
  children: ReactNode;
}) {
  const { d, dashed } = TRACE[status];
  return (
    <div className="relative isolate overflow-hidden bg-[#b81d17] text-white dark:bg-[#8e1712]">
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(rgb(255_255_255/0.16)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.16)_1px,transparent_1px),linear-gradient(rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.06)_1px,transparent_1px)] bg-[size:40px_40px,40px_40px,8px_8px,8px_8px]"
        aria-hidden
      />
      <div className="mx-auto max-w-6xl px-4 pt-9 sm:px-6 sm:pt-14">{children}</div>
      <svg
        key={status}
        viewBox={`0 0 ${WIDTH} 110`}
        preserveAspectRatio="xMidYMid slice"
        className="mb-24 mt-4 block h-[88px] w-full sm:mt-6 sm:h-[110px]"
        aria-hidden
      >
        <path
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={dashed ? undefined : 1}
          strokeDasharray={dashed ? "3 14" : 1}
          className={cn(
            !dashed && status !== "loading" && "motion-safe:animate-trace",
            status === "loading" && "motion-safe:animate-pulse",
            status === "idle" && "opacity-60",
          )}
        />
      </svg>
    </div>
  );
}

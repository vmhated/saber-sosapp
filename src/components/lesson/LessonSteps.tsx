import { Fragment } from "react";
import { Check, Lock } from "lucide-react";
import type { ActiveLessonStep } from "@/lib/lesson-steps";
import { cn } from "@/lib/utils";

const STEP_LABEL: Record<ActiveLessonStep, string> = {
  video: "Vídeo",
  interaction: "Atividade",
};

/** Numbered steps of a lesson. A step opens when the ones before it are complete. */
export function LessonSteps({
  steps,
  activeStep,
  onSelect,
}: {
  steps: { step: ActiveLessonStep; isCompleted: boolean; isUnlocked: boolean }[];
  activeStep: string;
  onSelect: (step: ActiveLessonStep) => void;
}) {
  return (
    <nav aria-label="Etapas da aula" className="flex items-center gap-2 sm:max-w-sm sm:gap-3">
      {steps.map(({ step, isCompleted, isUnlocked }, index) => {
        const isActive = step === activeStep;
        return (
          <Fragment key={step}>
            {index > 0 && (
              <span
                aria-hidden
                className={cn(
                  "h-0.5 min-w-4 flex-1 rounded-full transition-colors duration-300",
                  steps[index - 1].isCompleted ? "bg-success" : "bg-border",
                )}
              />
            )}
            <button
              type="button"
              onClick={() => onSelect(step)}
              disabled={!isUnlocked}
              aria-current={isActive ? "step" : undefined}
              className={cn(
                "flex min-h-11 shrink-0 items-center gap-2.5 rounded-full pr-3 text-sm font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed",
                isActive
                  ? "text-foreground"
                  : "text-muted-foreground enabled:hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "grid size-9 place-items-center rounded-full tabular-nums transition-colors",
                  isCompleted
                    ? "bg-success text-white"
                    : isActive
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card",
                  isActive &&
                    isCompleted &&
                    "ring-2 ring-success/30 ring-offset-2 ring-offset-background",
                )}
              >
                {isCompleted ? (
                  <Check className="size-4" strokeWidth={3} aria-hidden />
                ) : isUnlocked ? (
                  index + 1
                ) : (
                  <Lock className="size-4" aria-hidden />
                )}
              </span>
              {STEP_LABEL[step]}
              {isCompleted && <span className="sr-only">, concluída</span>}
            </button>
          </Fragment>
        );
      })}
    </nav>
  );
}

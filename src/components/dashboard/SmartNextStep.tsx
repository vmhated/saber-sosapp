import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, PlayCircle, CheckCircle2, RefreshCw } from "lucide-react";

interface SmartNextStepProps {
  recommendation: {
    type: "lesson" | "quiz" | "next_module" | "review";
    label: string;
    description: string;
    actionLabel: string;
    path: string;
    params?: Record<string, string>;
  } | null;
}

const ICONS = {
  lesson: PlayCircle,
  quiz: CheckCircle2,
  next_module: ArrowRight,
  review: RefreshCw,
};

export function SmartNextStep({ recommendation }: SmartNextStepProps) {
  if (!recommendation) return null;

  const Icon = ICONS[recommendation.type];

  return (
    <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-accent/50 p-4 sm:p-6 border border-primary/10">
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 sm:gap-4 min-w-0">
          <div className="mt-0.5 sm:mt-1 rounded-xl bg-primary/10 p-2 sm:p-2.5 text-primary shrink-0">
            <Icon className="size-5 sm:size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-primary/70">
              Próximo Passo Recomendado
            </p>
            <h3 className="mt-0.5 sm:mt-1 text-base sm:text-lg font-black tracking-tight break-words">
              {recommendation.label}
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 break-words">
              {recommendation.description}
            </p>
          </div>
        </div>
        <Button
          asChild
          className="rounded-full bg-primary hover:bg-primary/90 font-bold px-6 w-full sm:w-auto shrink-0 shadow-sm text-xs sm:text-sm"
        >
          <Link to={recommendation.path} params={recommendation.params as any}>
            {recommendation.actionLabel}{" "}
            <ArrowRight className="ml-1.5 sm:ml-2 size-3.5 sm:size-4" />
          </Link>
        </Button>
      </div>

      {/* Decorative background shape */}
      <div className="absolute -right-8 -top-8 size-32 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
    </div>
  );
}

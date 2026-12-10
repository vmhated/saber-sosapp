import React from "react";
import { Link } from "@tanstack/react-router";
import { PlayCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ModuleState } from "@/hooks/use-platform";

interface ProfileContinueCardProps {
  currentState: ModuleState | null;
}

export function ProfileContinueCard({ currentState }: ProfileContinueCardProps) {
  if (!currentState) {
    return (
      <div className="p-6 rounded-3xl border border-border bg-card/60 backdrop-blur-md text-center space-y-3">
        <h3 className="font-extrabold text-sm text-foreground flex items-center justify-center gap-2">
          <PlayCircle className="size-4 text-primary" /> Continue de onde parou
        </h3>
        <p className="text-xs text-muted-foreground">
          Você concluiu todos os módulos disponíveis ou ainda não iniciou sua primeira aula!
        </p>
        <Button
          asChild
          size="sm"
          className="rounded-full bg-primary text-primary-foreground font-bold text-xs"
        >
          <Link to="/modulos">Explorar Módulos</Link>
        </Button>
      </div>
    );
  }

  const { module, percent, smartRecommendation } = currentState;

  return (
    <div className="p-6 rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-primary/5 to-card/60 backdrop-blur-md space-y-4 shadow-sm relative overflow-hidden">
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/20 text-[10px] font-black uppercase tracking-wider">
          <PlayCircle className="size-3.5" /> Continue de onde parou
        </div>
        <span className="text-xs font-mono font-bold text-primary">{percent}% concluído</span>
      </div>

      <div className="space-y-1">
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
          Módulo: {module.title}
        </span>
        <h3 className="text-lg font-black text-foreground tracking-tight">
          {smartRecommendation?.label || "Próxima Aula da Formação"}
        </h3>
        <p className="text-xs text-muted-foreground">
          {smartRecommendation?.description ||
            "Avançar na grade curricular oficial do S.O.S Saber."}
        </p>
      </div>

      <div className="space-y-1.5">
        <Progress value={percent} className="h-2 bg-primary/10" />
      </div>

      <div className="pt-2 flex justify-end">
        {smartRecommendation?.path === "/modulos/$slug/aula/$lessonSlug" &&
        smartRecommendation.params ? (
          <Button
            asChild
            size="sm"
            className="rounded-full bg-primary hover:bg-primary/90 text-white font-extrabold text-xs px-5 shadow-sm gap-2"
          >
            <Link to="/modulos/$slug/aula/$lessonSlug" params={smartRecommendation.params as any}>
              <span>{smartRecommendation.actionLabel || "Continuar Aula"}</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        ) : smartRecommendation?.path === "/modulos/$slug/simulado" &&
          smartRecommendation.params ? (
          <Button
            asChild
            size="sm"
            className="rounded-full bg-primary hover:bg-primary/90 text-white font-extrabold text-xs px-5 shadow-sm gap-2"
          >
            <Link to="/modulos/$slug/simulado" params={smartRecommendation.params as any}>
              <span>Fazer Simulado Final</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        ) : (
          <Button
            asChild
            size="sm"
            className="rounded-full bg-primary hover:bg-primary/90 text-white font-extrabold text-xs px-5 shadow-sm gap-2"
          >
            <Link to="/modulos/$slug" params={{ slug: module.slug }}>
              <span>Acessar Módulo</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { Award, Eye, Sparkles } from "lucide-react";
import { formatDate } from "@/lib/platform";

interface CertificateCardProps {
  title: string;
  date: string;
  score: number;
  moduleId?: string;
  slug?: string;
  isFinal?: boolean;
}

export function CertificateCard({ title, date, score, isFinal }: CertificateCardProps) {
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border p-4 transition-colors ${
        isFinal
          ? "bg-gradient-to-br from-stone-950 via-stone-900 to-amber-950/40 text-white border-amber-400/30 hover:border-amber-400/60 shadow-md"
          : "bg-card/90 border-border/70 hover:border-primary/40"
      }`}
    >
      <div className="flex items-center gap-3.5 relative z-10">
        <div
          className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
            isFinal
              ? "bg-gradient-to-br from-amber-400/20 to-red-500/20 text-amber-300 border border-amber-400/40 shadow-sm"
              : "bg-primary/10 text-primary"
          }`}
        >
          {isFinal ? <Sparkles className="size-5" /> : <Award className="size-5" />}
        </div>

        <div className="min-w-0 flex-1">
          <span
            className={`block text-xs font-semibold ${
              isFinal ? "text-amber-400" : "text-primary"
            }`}
          >
            {isFinal ? "Formação completa" : "Módulo"}
          </span>
          <h4 className="truncate text-sm font-bold leading-tight mt-0.5">{title}</h4>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {score}% em {formatDate(date)}
          </p>
        </div>

        <Link
          to="/certificados"
          className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label={`Ver certificado: ${title}`}
        >
          <Eye className="size-4" />
        </Link>
      </div>
    </div>
  );
}

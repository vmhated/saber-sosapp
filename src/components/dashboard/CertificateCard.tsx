import { Link } from "@tanstack/react-router";
import { Award, Eye, Sparkles, ShieldCheck } from "lucide-react";
import { formatDate } from "@/lib/platform";

interface CertificateCardProps {
  title: string;
  date: string;
  score: number;
  moduleId: string;
  slug: string;
  isFinal?: boolean;
}

export function CertificateCard({ title, date, score, isFinal }: CertificateCardProps) {
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border p-4 transition-all duration-300 hover:shadow-lg ${
        isFinal
          ? "bg-gradient-to-br from-stone-950 via-stone-900 to-amber-950/40 text-white border-amber-400/30 hover:border-amber-400/60 shadow-md"
          : "bg-card/90 border-border/70 hover:border-[#E53935]/40 hover:bg-card"
      }`}
    >
      <div className="flex items-center gap-3.5 relative z-10">
        <div
          className={`flex size-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 ${
            isFinal
              ? "bg-gradient-to-br from-amber-400/20 to-red-500/20 text-amber-300 border border-amber-400/40 shadow-sm"
              : "bg-[#E53935]/10 text-[#E53935] border border-[#E53935]/20"
          }`}
        >
          {isFinal ? <Sparkles className="size-5" /> : <Award className="size-5" />}
        </div>

        <div className="min-w-0 flex-1">
          <span
            className={`text-[9px] font-extrabold uppercase tracking-wider block ${
              isFinal ? "text-amber-400" : "text-[#E53935]"
            }`}
          >
            {isFinal ? "✦ Formação Master" : "Módulo Especializado"}
          </span>
          <h4 className="truncate text-sm font-bold leading-tight mt-0.5 font-serif">{title}</h4>
          <p className="mt-1 text-xs text-muted-foreground font-mono">
            {score}% de aproveitamento • {formatDate(date)}
          </p>
        </div>

        <Link
          to="/certificados"
          className="size-8 flex items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-[#E53935] hover:text-white transition-all shrink-0"
          title="Ver Certificado"
        >
          <Eye className="size-4" />
        </Link>
      </div>

      {/* Decorative ambient background */}
      <div
        className={`absolute -bottom-8 -right-8 size-20 rounded-full transition-transform duration-300 group-hover:scale-150 pointer-events-none ${
          isFinal ? "bg-amber-500/10" : "bg-[#E53935]/5"
        }`}
      />
    </div>
  );
}

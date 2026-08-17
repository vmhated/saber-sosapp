import { Link } from "@tanstack/react-router";
import { Award, Eye, Sparkles } from "lucide-react";
import { formatDate } from "@/lib/platform";

interface CertificateCardProps {
  title: string;
  date: string;
  score: number;
  moduleId: string;
  slug: string;
  isFinal?: boolean;
}

export function CertificateCard({ title, date, score, slug, isFinal }: CertificateCardProps) {
  return (
    <div className={`group relative overflow-hidden rounded-2xl border p-4 transition-all hover:shadow-md ${
      isFinal 
        ? "bg-stone-950 text-white border-white/10 hover:border-[#E53935]/40" 
        : "bg-card border-border/60 hover:border-primary/30"
    }`}>
      <div className="flex items-center gap-4 relative z-10">
        <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110 ${
          isFinal 
            ? "bg-[#E53935]/20 text-[#E53935] border border-[#E53935]/30" 
            : "bg-[#E53935]/10 text-[#E53935]"
        }`}>
          {isFinal ? <Sparkles className="size-6" /> : <Award className="size-6" />}
        </div>
        <div className="min-w-0 flex-1">
          <span className={`text-[9px] font-bold uppercase tracking-wider block ${
            isFinal ? "text-[#E53935]" : "text-muted-foreground"
          }`}>
            {isFinal ? "Certificação Máxima" : "Certificado Digital"}
          </span>
          <h4 className="truncate text-sm font-bold leading-tight mt-0.5">{title}</h4>
          <p className="mt-1 text-xs text-muted-foreground">
            {score}% • {formatDate(date)}
          </p>
        </div>
        <Link 
          to="/certificados" 
          className="size-8 flex items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-[#E53935] hover:text-white transition-colors shrink-0"
          title="Ver Certificado"
        >
          <Eye className="size-4" />
        </Link>
      </div>
      
      {/* Decorative background element */}
      <div className="absolute -bottom-6 -right-6 size-16 rounded-full bg-[#E53935]/5 transition-transform group-hover:scale-150 pointer-events-none" />
    </div>
  );
}

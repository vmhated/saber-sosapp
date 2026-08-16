import { Link } from "@tanstack/react-router";
import { Zap, Eye } from "lucide-react";
import { formatDate } from "@/lib/platform";

interface CertificateCardProps {
  title: string;
  date: string;
  score: number;
  moduleId: string;
  slug: string;
}

export function CertificateCard({ title, date, score, slug }: CertificateCardProps) {
  return (
    <div className="group relative overflow-hidden rounded-2xl bg-card border border-border/60 p-4 transition-all hover:border-primary/30 hover:shadow-soft">
      <div className="flex items-center gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-110">
          <Zap className="size-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-sm font-bold leading-none">{title}</h4>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {score}% de score • {formatDate(date)}
          </p>
        </div>
        <Link 
          to="/perfil" 
          className="size-8 flex items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
          title="Ver Desempenho"
        >
          <Eye className="size-4" />
        </Link>
      </div>
      
      {/* Decorative background element */}
      <div className="absolute -bottom-6 -right-6 size-16 rounded-full bg-primary/5 transition-transform group-hover:scale-150" />
    </div>
  );
}

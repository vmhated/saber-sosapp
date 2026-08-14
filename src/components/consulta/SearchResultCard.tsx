import { Link } from "@tanstack/react-router";
import { Info, ChevronRight, BookOpen, Video, FileText, AlertTriangle, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { SearchResult } from "@/lib/queries";

export function SearchResultCard({ result }: { result: SearchResult }) {
  const Icon = {
    MODULE: BookOpen,
    LESSON: Video,
    SITUATION: AlertTriangle,
    QUICK_REF: Shield,
    PDF: FileText,
  }[result.type] || Info;

  const typeLabels = {
    MODULE: "Módulo",
    LESSON: "Aula",
    SITUATION: "Situação",
    QUICK_REF: "Referência",
    PDF: "Material PDF",
  };

  const typeColors = {
    MODULE: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    LESSON: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    SITUATION: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    QUICK_REF: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    PDF: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  }[result.type] || "bg-muted text-muted-foreground dark:bg-muted/20 dark:text-muted-foreground";

  return (
    <Link 
      to={result.url as any}
      className="flex items-start gap-5 p-5 rounded-2xl border border-border bg-white dark:bg-card hover:border-primary/20 hover:shadow-soft transition-all group"
    >
      <div className={cn("size-12 rounded-xl flex items-center justify-center shrink-0", typeColors)}>
        <Icon className="size-6" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <Badge variant="outline" className={cn("text-[10px] uppercase font-bold tracking-wider py-0", typeColors, "border-none")}>
            {typeLabels[result.type]}
          </Badge>
          {result.moduleTitle && (
            <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
              • Módulo: {result.moduleTitle}
            </span>
          )}
        </div>
        <h3 className="text-lg font-bold group-hover:text-primary transition-colors leading-snug text-foreground">{result.title}</h3>
        <p className="text-sm text-muted-foreground mt-1 line-clamp-2 leading-relaxed">{result.description}</p>
      </div>
      <ChevronRight className="size-5 text-muted-foreground self-center group-hover:text-primary group-hover:translate-x-1 transition-all" />
    </Link>
  );
}

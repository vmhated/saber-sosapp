import { Link } from "@tanstack/react-router";
import { Info, ChevronRight, BookOpen, Video, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { SearchResult } from "@/lib/queries";

export function SearchResultCard({ result }: { result: SearchResult }) {
  const Icon =
    {
      MODULE: BookOpen,
      LESSON: Video,
      QUICK_REF: Shield,
    }[result.type] || Info;

  const typeLabels = {
    MODULE: "Módulo",
    LESSON: "Aula",
    QUICK_REF: "Referência",
  };

  const typeColors =
    {
      MODULE: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
      LESSON: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
      QUICK_REF: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    }[result.type] || "bg-muted text-muted-foreground dark:bg-muted/20 dark:text-muted-foreground";

  return (
    <Link
      to={result.url as any}
      className="group flex items-start gap-3 rounded-2xl border border-border bg-card p-4 outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-primary/40 sm:gap-4 sm:p-5"
    >
      <div
        className={cn("size-10 sm:size-11 rounded-xl flex items-center justify-center shrink-0", typeColors)}
      >
        <Icon className="size-5" aria-hidden />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <Badge
            variant="outline"
            className={cn(
              "py-0.5 text-xs font-semibold",
              typeColors,
              "border-none",
            )}
          >
            {typeLabels[result.type]}
          </Badge>
          {result.moduleTitle && (
            <span className="text-xs text-muted-foreground">
              {result.moduleTitle}
            </span>
          )}
        </div>
        <h3 className="text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-lg">
          {result.title}
        </h3>
        <p className="text-sm text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
          {result.description}
        </p>
      </div>
      <ChevronRight className="size-5 shrink-0 self-center text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

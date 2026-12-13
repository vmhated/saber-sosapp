import { Link } from "@tanstack/react-router";
import { ChevronRight, BookOpen } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  active?: boolean;
}

interface CmsBreadcrumbProps {
  items: BreadcrumbItem[];
}

export function CmsBreadcrumb({ items }: CmsBreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center gap-1.5 text-xs text-muted-foreground font-semibold flex-wrap"
    >
      <Link
        to="/admin/content"
        className="flex min-h-8 items-center gap-1 hover:text-foreground transition-colors text-muted-foreground font-bold"
      >
        <BookOpen className="size-3.5 text-primary" />
        <span>CMS Educacional</span>
      </Link>

      {items.map((item, idx) => (
        <div key={idx} className="flex min-w-0 items-center gap-1.5">
          <ChevronRight className="size-3 text-muted-foreground/60 shrink-0" />
          {item.href && !item.active ? (
            <Link
              to={item.href as any}
              className="max-w-[200px] truncate py-2 font-semibold text-foreground/80 transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ) : (
            <span className="font-extrabold text-foreground max-w-[240px] truncate">
              {item.label}
            </span>
          )}
        </div>
      ))}
    </nav>
  );
}

import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatsGridProps {
  stats: {
    label: string;
    value: string | number;
    icon: LucideIcon;
    color?: string;
  }[];
}

export function StatsGrid({ stats }: StatsGridProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {stats.map((stat, i) => (
        <div
          key={i}
          className="soft-card p-3.5 sm:p-5 border border-border/50 flex flex-col justify-between min-h-[105px] sm:min-h-[128px] hover:border-primary/20 transition-colors group"
        >
          <div
            className={cn(
              "size-8 sm:size-9 rounded-lg sm:rounded-xl flex items-center justify-center transition-colors shrink-0",
              stat.color ||
                "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground",
            )}
          >
            <stat.icon className="size-4 sm:size-5" />
          </div>
          <div className="mt-2 sm:mt-0">
            <p className="text-xl sm:text-2xl font-black tracking-tight leading-none font-mono">
              {stat.value}
            </p>
            <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground mt-1 truncate">
              {stat.label}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

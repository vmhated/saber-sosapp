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
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, i) => (
        <div key={i} className="soft-card p-5 border border-border/50 flex flex-col justify-between h-32 hover:border-primary/20 transition-colors group">
          <div className={cn("size-9 rounded-xl flex items-center justify-center transition-colors", stat.color || "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground")}>
            <stat.icon className="size-5" />
          </div>
          <div>
            <p className="text-2xl font-black tracking-tighter">{stat.value}</p>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{stat.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

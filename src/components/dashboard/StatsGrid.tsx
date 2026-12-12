import { LucideIcon } from "lucide-react";

interface StatsGridProps {
  stats: {
    label: string;
    value: string | number;
    icon: LucideIcon;
  }[];
}

/** One divided panel instead of four floating cards: same numbers, less empty space. */
export function StatsGrid({ stats }: StatsGridProps) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="flex items-center gap-3 bg-card p-4 sm:p-5">
          <stat.icon className="size-5 shrink-0 text-primary" aria-hidden />
          <div className="flex min-w-0 flex-col-reverse">
            <dt className="mt-1 text-xs leading-snug text-muted-foreground sm:text-sm">
              {stat.label}
            </dt>
            <dd className="text-xl font-extrabold leading-none tracking-tight tabular-nums sm:text-2xl">
              {stat.value}
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

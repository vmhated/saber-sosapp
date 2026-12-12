import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder with the same outline as the page that is loading, so nothing jumps when it arrives. */
export function PageSkeleton({
  variant = "cards",
  label,
}: {
  variant?: "cards" | "trail" | "lesson";
  /** Read by screen readers while the page loads. */
  label: string;
}) {
  if (variant === "lesson") {
    return (
      <div className="space-y-5" role="status">
        <span className="sr-only">{label}</span>
        <Skeleton className="h-4 w-40" />
        <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-6">
            <Skeleton className="-mx-4 aspect-video rounded-none sm:mx-0 sm:rounded-2xl" />
            <Skeleton className="h-9 w-3/4 max-w-md" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="stack-page" role="status">
      <span className="sr-only">{label}</span>
      <div className="space-y-3">
        <Skeleton className="h-9 w-3/4 max-w-md" />
        <Skeleton className="h-4 w-full max-w-lg" />
      </div>
      {variant === "trail" ? (
        <div className="space-y-5">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      )}
    </div>
  );
}

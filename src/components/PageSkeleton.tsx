import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder with the same outline as the page that is loading, so nothing jumps when it arrives. */
export function PageSkeleton({
  variant = "cards",
  label,
}: {
  variant?: "cards" | "lesson";
  /** Read by screen readers while the page loads. */
  label: string;
}) {
  return (
    <div className="stack-page" role="status">
      <span className="sr-only">{label}</span>
      <div className="space-y-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-3/4 max-w-md" />
        <Skeleton className="h-4 w-full max-w-lg" />
      </div>
      {variant === "lesson" ? (
        <>
          <Skeleton className="aspect-video w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </>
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

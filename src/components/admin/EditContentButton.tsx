import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRole } from "@/hooks/use-platform";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";

interface EditContentButtonProps {
  type: "module" | "lesson";
  id: string;
  moduleId?: string;
  className?: string;
}

export function EditContentButton({ type, id, moduleId, className }: EditContentButtonProps) {
  const { isSuperAdmin } = useRole();

  if (!isSuperAdmin) return null;

  const editPath =
    type === "module"
      ? `/admin/modules/${id}/edit`
      : `/admin/modules/${moduleId}/lessons/${id}/edit`;

  return (
    <Button
      asChild
      size="sm"
      variant="outline"
      // Below `lg` it is a round button that sits above the bottom navigation.
      className={cn(
        "group fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-20 size-12 rounded-full border-primary/20 bg-background/80 p-0 font-bold shadow-xl backdrop-blur-md transition-all duration-300 hover:bg-primary hover:text-primary-foreground sm:h-12 lg:bottom-6 lg:right-6 lg:h-9 lg:w-auto lg:px-6",
        className,
      )}
    >
      <Link to={editPath as any} aria-label="Editar conteúdo">
        <Pencil className="size-4 transition-transform group-hover:rotate-12" />
        <span className="hidden lg:inline">Editar conteúdo</span>
      </Link>
    </Button>
  );
}

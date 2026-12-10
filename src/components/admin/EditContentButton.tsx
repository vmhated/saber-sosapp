import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRole } from "@/hooks/use-platform";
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
      className={`fixed bottom-6 right-6 z-[60] h-12 rounded-full border-primary/20 bg-background/80 px-6 font-bold shadow-xl backdrop-blur-md hover:bg-primary hover:text-primary-foreground transition-all duration-300 group ${className}`}
    >
      <Link to={editPath as any}>
        <Pencil className="mr-2 size-4 group-hover:rotate-12 transition-transform" />
        ✏️ Editar conteúdo
      </Link>
    </Button>
  );
}

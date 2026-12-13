import { ReactNode } from "react";
import {
  MoreVertical,
  Pencil,
  CheckCircle2,
  AlertTriangle,
  Circle,
  LucideIcon,
  Trash2,
  Copy,
  ArrowUpDown,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type SectionStatus = "configured" | "attention" | "not_configured";

interface CmsSectionCardProps {
  icon: LucideIcon;
  iconColor?: string;
  title: string;
  subtitle: string;
  status: SectionStatus;
  statusText?: string;
  summaryInfo?: ReactNode;
  onEdit: () => void;
  onDuplicate?: () => void;
  onReorder?: () => void;
  onPreview?: () => void;
  onDelete?: () => void;
  className?: string;
}

export function CmsSectionCard({
  icon: Icon,
  iconColor = "text-primary bg-primary/10",
  title,
  subtitle,
  status,
  statusText,
  summaryInfo,
  onEdit,
  onDuplicate,
  onReorder,
  onPreview,
  onDelete,
  className,
}: CmsSectionCardProps) {
  const getStatusBadge = () => {
    switch (status) {
      case "configured":
        return (
          <Badge
            variant="outline"
            className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1"
          >
            <CheckCircle2 className="size-3" />
            <span>{statusText || "Configurado"}</span>
          </Badge>
        );
      case "attention":
        return (
          <Badge
            variant="outline"
            className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1"
          >
            <AlertTriangle className="size-3" />
            <span>{statusText || "Atenção"}</span>
          </Badge>
        );
      default:
        return (
          <Badge
            variant="outline"
            className="bg-stone-500/10 text-stone-600 dark:text-stone-400 border-stone-500/20 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1"
          >
            <Circle className="size-3 text-stone-400" />
            <span>{statusText || "Não configurado"}</span>
          </Badge>
        );
    }
  };

  return (
    <div
      className={cn(
        "group relative min-w-0 rounded-3xl border border-border/80 bg-card p-4 sm:p-6 shadow-sm hover:border-primary/40 hover:shadow-md transition-all space-y-4 flex flex-col justify-between",
        className,
      )}
    >
      {/* Top Card Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 sm:flex-nowrap">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={cn(
                "size-11 rounded-2xl flex items-center justify-center shrink-0",
                iconColor,
              )}
            >
              <Icon className="size-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-foreground text-sm tracking-tight">{title}</h4>
              <p className="text-xs text-muted-foreground line-clamp-1">{subtitle}</p>
            </div>
          </div>

          <div className="flex w-full shrink-0 items-center justify-between gap-1 sm:w-auto">
            {getStatusBadge()}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full sm:size-8 text-muted-foreground hover:text-foreground"
                >
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40 rounded-2xl">
                <DropdownMenuItem onClick={onEdit} className="text-xs font-semibold gap-2">
                  <Pencil className="size-3.5 text-primary" /> Editar
                </DropdownMenuItem>

                {onPreview && (
                  <DropdownMenuItem onClick={onPreview} className="text-xs font-semibold gap-2">
                    <Eye className="size-3.5" /> Pré-visualizar
                  </DropdownMenuItem>
                )}

                {onDuplicate && (
                  <DropdownMenuItem onClick={onDuplicate} className="text-xs font-semibold gap-2">
                    <Copy className="size-3.5" /> Duplicar
                  </DropdownMenuItem>
                )}

                {onReorder && (
                  <DropdownMenuItem onClick={onReorder} className="text-xs font-semibold gap-2">
                    <ArrowUpDown className="size-3.5" /> Reordenar
                  </DropdownMenuItem>
                )}

                {onDelete && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={onDelete}
                      className="text-xs font-semibold gap-2 text-destructive"
                    >
                      <Trash2 className="size-3.5" /> Excluir
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Summary Details Body */}
        {summaryInfo && (
          <div className="min-w-0 p-3.5 rounded-2xl bg-muted/20 border border-border/50 text-xs text-foreground font-medium space-y-1">
            {summaryInfo}
          </div>
        )}
      </div>

      {/* Contextual Action Button */}
      <div className="pt-2 border-t border-border/40 flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground font-semibold">
          {status === "configured" ? "Pronto para os alunos" : "Requer configuração"}
        </span>

        <Button
          onClick={onEdit}
          size="sm"
          className="rounded-full font-bold text-xs px-4 sm:h-8 bg-primary/10 hover:bg-primary text-primary hover:text-white transition-all gap-1.5 shadow-none"
        >
          <Pencil className="size-3.5" /> Editar
        </Button>
      </div>
    </div>
  );
}

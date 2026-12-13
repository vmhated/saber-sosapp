import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Eye } from "lucide-react";
import { toYoutubeEmbedUrl } from "@/lib/youtube";

interface CmsStudentPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lessonTitle: string;
  moduleTitle: string;
  videoUrl?: string;
}

export function CmsStudentPreviewModal({
  open,
  onOpenChange,
  lessonTitle,
  moduleTitle,
  videoUrl,
}: CmsStudentPreviewModalProps) {
  const embedUrl = videoUrl ? toYoutubeEmbedUrl(videoUrl) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden rounded-3xl border-border">
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 sm:px-6 pr-12 sm:pr-12 py-2.5 flex items-center justify-between gap-3 text-xs font-bold text-amber-700 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <Eye className="size-4 shrink-0" />
            <span>
              <strong>Pré-visualização do aluno:</strong> nenhum progresso será salvo.
            </span>
          </div>
          <Badge variant="outline" className="border-amber-500/40 text-[10px] uppercase font-black">
            Sandbox
          </Badge>
        </div>

        <DialogHeader className="p-4 sm:p-6 border-b border-border bg-card">
          <span className="text-[10px] font-black uppercase tracking-widest text-primary block">
            {moduleTitle}
          </span>
          <DialogTitle className="text-xl font-black text-foreground">{lessonTitle}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-background">
          {embedUrl ? (
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-lg">
              <iframe
                src={embedUrl}
                title={lessonTitle}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="p-12 text-center text-muted-foreground text-sm font-semibold border border-dashed rounded-2xl">
              Nenhum URL de vídeo do YouTube configurado.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Eye,
  Video,
  FileText,
  HelpCircle,
  FileDown,
  Sparkles,
  ShieldCheck,
  X,
  BookOpen,
} from "lucide-react";
import { Markdown } from "@/components/Markdown";
import { PdfViewer } from "@/components/PdfViewer";
import { toYoutubeEmbedUrl } from "@/lib/youtube";

interface CmsStudentPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lessonTitle: string;
  moduleTitle: string;
  videoUrl?: string;
  pdfUrl?: string;
  contentMd?: string;
  situations?: any[];
}

export function CmsStudentPreviewModal({
  open,
  onOpenChange,
  lessonTitle,
  moduleTitle,
  videoUrl,
  pdfUrl,
  contentMd,
  situations = [],
}: CmsStudentPreviewModalProps) {
  const [activeTab, setActiveTab] = useState<"video" | "situations" | "text" | "pdf">(
    videoUrl ? "video" : pdfUrl ? "pdf" : "text"
  );

  const embedUrl = videoUrl ? toYoutubeEmbedUrl(videoUrl) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden rounded-3xl border-border">
        {/* Top Sandbox Notice Header */}
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-6 py-2.5 flex items-center justify-between text-xs font-bold text-amber-700 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <Eye className="size-4 shrink-0" />
            <span>
              <strong>Modo de Pré-visualização do Aluno:</strong> Nenhuma métrica de progresso, cronômetro ou salvamento de banco é alterado.
            </span>
          </div>
          <Badge variant="outline" className="border-amber-500/40 text-[10px] uppercase font-black">
            Sandbox Safe
          </Badge>
        </div>

        {/* Modal Header */}
        <DialogHeader className="p-6 border-b border-border bg-card">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-primary block">
                {moduleTitle}
              </span>
              <DialogTitle className="text-xl font-black text-foreground">
                {lessonTitle}
              </DialogTitle>
            </div>

            {/* Tab Selectors */}
            <div className="flex items-center gap-1.5 p-1 bg-muted/40 rounded-full border border-border/50">
              {videoUrl && (
                <Button
                  variant={activeTab === "video" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setActiveTab("video")}
                  className="rounded-full text-xs font-bold gap-1 px-3.5 h-8"
                >
                  <Video className="size-3.5 text-primary" /> Vídeo
                </Button>
              )}

              {situations.length > 0 && (
                <Button
                  variant={activeTab === "situations" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setActiveTab("situations")}
                  className="rounded-full text-xs font-bold gap-1 px-3.5 h-8"
                >
                  <HelpCircle className="size-3.5 text-blue-500" /> Situações ({situations.length})
                </Button>
              )}

              {contentMd && (
                <Button
                  variant={activeTab === "text" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setActiveTab("text")}
                  className="rounded-full text-xs font-bold gap-1 px-3.5 h-8"
                >
                  <FileText className="size-3.5 text-amber-500" /> Conteúdo
                </Button>
              )}

              {pdfUrl && (
                <Button
                  variant={activeTab === "pdf" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setActiveTab("pdf")}
                  className="rounded-full text-xs font-bold gap-1 px-3.5 h-8"
                >
                  <FileDown className="size-3.5 text-purple-500" /> PDF
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Modal Main View Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-background">
          {activeTab === "video" && (
            <div className="space-y-4">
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
          )}

          {activeTab === "situations" && (
            <div className="space-y-4">
              <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                Situações Práticas do Dia a Dia
              </h4>
              <div className="grid gap-3 sm:grid-cols-2">
                {situations.map((sit, idx) => (
                  <div
                    key={sit.id || idx}
                    className="p-4 rounded-2xl border border-border bg-card space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="size-6 rounded-full bg-primary/10 text-primary text-xs font-black flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <h5 className="font-bold text-sm text-foreground">{sit.title}</h5>
                    </div>
                    {sit.description && (
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {sit.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "text" && (
            <div className="p-6 rounded-3xl border border-border bg-card space-y-4 max-w-none">
              <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                Texto Educacional
              </h4>
              <Markdown source={contentMd || "Nenhum conteúdo de texto cadastrado."} />
            </div>
          )}

          {activeTab === "pdf" && (
            <div className="space-y-4">
              {pdfUrl ? (
                <PdfViewer
                  url={pdfUrl}
                  onLoadSuccess={() => {
                    /* Preview only */
                  }}
                />
              ) : (
                <div className="p-12 text-center text-muted-foreground text-sm font-semibold border border-dashed rounded-2xl">
                  Nenhum arquivo PDF anexado.
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

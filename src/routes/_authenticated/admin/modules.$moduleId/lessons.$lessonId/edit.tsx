import { createFileRoute } from "@tanstack/react-router";
import { useModules, useLessons } from "@/hooks/use-platform";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Eye, Loader2, Pencil, Save, Video, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { updateLesson } from "@/lib/cms.functions";
import { qk } from "@/lib/queries";
import { extractYoutubeId, toYoutubeEmbedUrl } from "@/lib/youtube";
import { CmsBreadcrumb } from "@/components/admin/CmsBreadcrumb";
import { CmsSidebar } from "@/components/admin/CmsSidebar";
import { CmsSectionCard, type SectionStatus } from "@/components/admin/CmsSectionCard";
import { CmsStudentPreviewModal } from "@/components/admin/CmsStudentPreviewModal";

export const Route = createFileRoute(
  "/_authenticated/admin/modules/$moduleId/lessons/$lessonId/edit",
)({
  head: () => ({
    meta: [
      { title: "Editar Aula — CMS Educacional" },
      { name: "description", content: "Gerenciamento dos dados e do vídeo da aula." },
    ],
  }),
  component: AdminLessonEditPage,
});

type LessonForm = {
  title: string;
  slug: string;
  kind: "video";
  video_url: string;
  video_duration_seconds: number;
  status: "draft" | "published";
  order_index: number;
};

function AdminLessonEditPage() {
  const { moduleId, lessonId } = Route.useParams();
  const qc = useQueryClient();
  const { data: modules } = useModules(true);
  const { data: lessons, refetch: refetchLessons } = useLessons(moduleId, true);
  const updateLessonFn = useServerFn(updateLesson);
  const module = modules?.find((item) => item.id === moduleId);
  const lesson = lessons?.find((item) => item.id === lessonId);

  const [formData, setFormData] = useState<LessonForm | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [studentPreviewOpen, setStudentPreviewOpen] = useState(false);
  const [activeEditor, setActiveEditor] = useState<"metadata" | "video" | null>(null);

  useEffect(() => {
    if (!lesson) return;
    setFormData({
      title: lesson.title || "",
      slug: lesson.slug || "",
      kind: "video",
      video_url: lesson.video_url || "",
      video_duration_seconds: lesson.video_duration_seconds || 0,
      status: lesson.status === "published" ? "published" : "draft",
      order_index: lesson.order_index || 1,
    });
  }, [lesson]);

  async function handleSaveLesson() {
    if (!formData) return;
    setIsSaving(true);
    try {
      await updateLessonFn({
        data: { id: lessonId, updates: formData, summary: "Atualizou configurações da aula" },
      });
      toast.success("Alterações salvas com sucesso!");
      await refetchLessons();
      qc.invalidateQueries({ queryKey: qk.modules(true) });
    } catch (error: any) {
      toast.error(error.message || "Erro ao salvar aula");
    } finally {
      setIsSaving(false);
    }
  }

  const videoStatus: SectionStatus = formData?.video_url
    ? extractYoutubeId(formData.video_url)
      ? "configured"
      : "attention"
    : "not_configured";

  return (
    <div className="flex flex-1 h-full w-full overflow-hidden bg-background">
      <CmsSidebar currentModuleId={moduleId} currentLessonId={lessonId} />
      <div className="min-w-0 flex-1 overflow-y-auto p-4 pb-24 sm:p-8 sm:pb-24 lg:pb-8 space-y-8">
        {!module || !lesson || !formData ? (
          <div className="p-12 text-center text-muted-foreground font-semibold flex items-center justify-center gap-2">
            <Loader2 className="size-5 animate-spin text-primary" />
            <span>Carregando dados da aula...</span>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="space-y-4">
              <CmsBreadcrumb
                items={[
                  { label: "Módulos", href: "/admin/modules" },
                  { label: module.title, href: `/admin/modules/${moduleId}/edit` },
                  { label: lesson.title, active: true },
                ]}
              />

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/60 pb-6">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground break-words">
                      {lesson.title}
                    </h1>
                    <Badge
                      variant="outline"
                      className={
                        formData.status === "published"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-black"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px] font-black"
                      }
                    >
                      {formData.status === "published" ? "Publicada" : "Rascunho"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground font-medium">
                    Módulo: <strong>{module.title}</strong> • Aula {formData.order_index}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setStudentPreviewOpen(true)}
                    className="rounded-full text-xs font-bold gap-1.5 border-border shadow-none"
                  >
                    <Eye className="size-3.5 text-primary" /> Visualizar como Aluno
                  </Button>
                  <Button
                    onClick={() => setActiveEditor("metadata")}
                    variant="outline"
                    className="rounded-full text-xs font-bold gap-1.5 border-border shadow-none"
                  >
                    <Pencil className="size-3.5" /> Dados da Aula
                  </Button>
                  <Button
                    onClick={handleSaveLesson}
                    loading={isSaving}
                    loadingText="Salvando..."
                    className="rounded-full font-bold text-xs shadow-sm gap-1.5"
                  >
                    <Save className="size-3.5" /> Salvar Alterações
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                  <Layers className="size-4 text-primary" /> Seções da Aula
                </h2>
                <span className="hidden sm:block text-xs text-muted-foreground font-semibold">
                  Configure os dados e o vídeo apresentado ao aluno.
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <CmsSectionCard
                  icon={Video}
                  title="Vídeo da Aula"
                  subtitle="Videoaula principal hospedada no YouTube"
                  status={videoStatus}
                  statusText={
                    videoStatus === "configured"
                      ? "YouTube Configurado"
                      : videoStatus === "attention"
                        ? "URL Inválido"
                        : "Sem Vídeo"
                  }
                  summaryInfo={
                    formData.video_url ? (
                      <div className="space-y-1 min-w-0">
                        <span className="font-extrabold block truncate">{formData.video_url}</span>
                        <span className="text-[10px] text-muted-foreground block">
                          Conclusão automática perto do final do vídeo
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground italic">
                        Nenhum URL de vídeo cadastrado.
                      </span>
                    )
                  }
                  onEdit={() => setActiveEditor("video")}
                  onPreview={() => setStudentPreviewOpen(true)}
                />
              </div>
            </div>

            <Dialog
              open={activeEditor === "metadata"}
              onOpenChange={(open) => !open && setActiveEditor(null)}
            >
              <DialogContent className="max-w-xl rounded-3xl p-6 space-y-4">
                <DialogHeader>
                  <DialogTitle className="text-lg font-black flex items-center gap-2">
                    <Pencil className="size-5 text-primary" /> Editar Dados da Aula
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="grid gap-2">
                    <Label htmlFor="title" className="text-xs font-extrabold">
                      Título da Aula
                    </Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(event) => setFormData({ ...formData, title: event.target.value })}
                      className="rounded-xl text-xs h-9"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="slug" className="text-xs font-extrabold">
                      Slug (URL)
                    </Label>
                    <Input
                      id="slug"
                      value={formData.slug}
                      onChange={(event) => setFormData({ ...formData, slug: event.target.value })}
                      className="rounded-xl text-xs h-9 font-mono"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-xs font-extrabold">Status de Publicação</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value: "draft" | "published") =>
                        setFormData({ ...formData, status: value })
                      }
                    >
                      <SelectTrigger className="rounded-xl text-xs h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        <SelectItem value="draft">Rascunho</SelectItem>
                        <SelectItem value="published">Publicado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
                  <Button
                    variant="ghost"
                    onClick={() => setActiveEditor(null)}
                    className="rounded-full text-xs font-bold"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={async () => {
                      await handleSaveLesson();
                      setActiveEditor(null);
                    }}
                    loading={isSaving}
                    className="rounded-full font-bold text-xs px-5"
                  >
                    Salvar Alterações
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog
              open={activeEditor === "video"}
              onOpenChange={(open) => !open && setActiveEditor(null)}
            >
              <DialogContent className="max-w-2xl rounded-3xl p-6 space-y-4">
                <DialogHeader>
                  <DialogTitle className="text-lg font-black flex items-center gap-2">
                    <Video className="size-5 text-primary" /> Editar Vídeo da Aula
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="grid gap-2">
                    <Label htmlFor="video_url" className="text-xs font-extrabold">
                      URL do Vídeo (YouTube)
                    </Label>
                    <Input
                      id="video_url"
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={formData.video_url}
                      onChange={(event) =>
                        setFormData({ ...formData, video_url: event.target.value })
                      }
                      className="rounded-xl text-xs h-9 font-mono"
                    />
                  </div>
                  {formData.video_url && extractYoutubeId(formData.video_url) && (
                    <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-md">
                      <iframe
                        src={toYoutubeEmbedUrl(formData.video_url)!}
                        title="Pré-visualização do vídeo"
                        className="w-full h-full border-0"
                        allowFullScreen
                      />
                    </div>
                  )}
                  <div className="p-3.5 rounded-2xl bg-muted/30 border border-border text-xs text-muted-foreground space-y-1">
                    <span className="font-extrabold text-foreground block">Regra de conclusão</span>
                    <p>
                      A etapa de vídeo é concluída automaticamente quando restarem aproximadamente 2
                      minutos.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
                  <Button
                    variant="ghost"
                    onClick={() => setActiveEditor(null)}
                    className="rounded-full text-xs font-bold"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={async () => {
                      await handleSaveLesson();
                      setActiveEditor(null);
                    }}
                    loading={isSaving}
                    className="rounded-full font-bold text-xs px-5"
                  >
                    Salvar Alterações
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <CmsStudentPreviewModal
              open={studentPreviewOpen}
              onOpenChange={setStudentPreviewOpen}
              lessonTitle={lesson.title}
              moduleTitle={module.title}
              videoUrl={formData.video_url}
            />
          </div>
        )}
      </div>
    </div>
  );
}

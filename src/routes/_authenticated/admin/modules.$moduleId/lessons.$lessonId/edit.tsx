import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useModules, useLessons } from "@/hooks/use-platform";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import {
  Save,
  Eye,
  ArrowLeft,
  Loader2,
  Play,
  AlertCircle,
  CheckCircle2,
  FileText,
  Video,
  HelpCircle,
  FileDown,
  Trash2,
  Plus,
  Image as ImageIcon,
  Pencil,
  X,
  Upload,
  Layers,
  Copy,
  ArrowUpDown,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  updateLesson,
  getYoutubeMetadata,
  createLessonSituation,
  updateLessonSituation,
  deleteLessonSituation,
  createLessonIllustration,
  updateLessonIllustration,
  deleteLessonIllustration,
  createLessonSection,
  updateLessonSection,
  deleteLessonSection,
} from "@/lib/cms.functions";

import {
  qk,
  fetchLessonSituations,
  fetchLessonIllustrations,
  fetchLessonSections,
} from "@/lib/queries";
import { extractYoutubeId, toYoutubeEmbedUrl } from "@/lib/youtube";
import { supabase } from "@/integrations/supabase/client";
import { RichTextEditor } from "@/components/RichTextEditor";
import { PdfViewer } from "@/components/PdfViewer";
import { CmsBreadcrumb } from "@/components/admin/CmsBreadcrumb";
import { CmsSidebar } from "@/components/admin/CmsSidebar";
import { CmsSectionCard, SectionStatus } from "@/components/admin/CmsSectionCard";
import { CmsStudentPreviewModal } from "@/components/admin/CmsStudentPreviewModal";

export const Route = createFileRoute("/_authenticated/admin/modules/$moduleId/lessons/$lessonId/edit")({
  head: () => ({
    meta: [
      { title: "Editar Aula — CMS Educacional" },
      { name: "description", content: "Gerenciamento e edição de vídeo, situações, texto e PDF da aula." },
    ],
  }),
  component: AdminLessonEditPage,
});

function AdminLessonEditPage() {
  const { moduleId, lessonId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: modules } = useModules(true);
  const { data: lessons, refetch: refetchLessons } = useLessons(moduleId, true);

  // Server functions
  const updateLessonFn = useServerFn(updateLesson);
  const getYoutubeFn = useServerFn(getYoutubeMetadata);
  const createSituationFn = useServerFn(createLessonSituation);
  const updateSituationFn = useServerFn(updateLessonSituation);
  const deleteSituationFn = useServerFn(deleteLessonSituation);
  const createIllustrationFn = useServerFn(createLessonIllustration);
  const updateIllustrationFn = useServerFn(updateLessonIllustration);
  const deleteIllustrationFn = useServerFn(deleteLessonIllustration);

  const module = modules?.find((m) => m.id === moduleId);
  const lesson = lessons?.find((l) => l.id === lessonId);

  // Data Queries
  const { data: situations, refetch: refetchSituations } = useQuery({
    queryKey: ["admin-lesson-situations", lessonId],
    queryFn: () => fetchLessonSituations(lessonId),
    enabled: !!lessonId,
  });

  const { data: illustrations, refetch: refetchIllustrations } = useQuery({
    queryKey: qk.illustrations(lessonId),
    queryFn: () => fetchLessonIllustrations(lessonId),
    enabled: !!lessonId,
  });

  // State Management
  const [formData, setFormData] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [studentPreviewOpen, setStudentPreviewOpen] = useState(false);

  // Active Focused Overlay Editors
  const [activeEditor, setActiveEditor] = useState<"metadata" | "video" | "situations" | "text" | "pdf" | "illustrations" | null>(null);

  // Situation / Illustration Form State
  const [editingSituation, setEditingSituation] = useState<any>(null);
  const [situationForm, setSituationForm] = useState<{
    title: string;
    description: string;
    image_url: string;
    caption: string;
    explanations: Array<{ title: string; description: string }>;
    key_point: string;
  }>({
    title: "",
    description: "",
    image_url: "",
    caption: "",
    explanations: [{ title: "", description: "" }],
    key_point: "",
  });

  const [isUploadingImage, setIsUploadingImage] = useState(false);

  useEffect(() => {
    if (lesson) {
      setFormData({
        title: lesson.title || "",
        slug: lesson.slug || "",
        kind: lesson.kind || "video",
        content_md: (lesson as any).content_md || "",
        video_url: (lesson as any).video_url || "",
        video_duration_seconds: (lesson as any).video_duration_seconds || 0,
        pdf_url: (lesson as any).pdf_url || "",
        status: lesson.status || "draft",
        order_index: lesson.order_index || 1,
      });
    }
  }, [lesson]);

  async function handleSaveLesson() {
    if (!formData) return;
    setIsSaving(true);
    try {
      await updateLessonFn({
        data: {
          id: lessonId,
          updates: formData,
          summary: "Atualizou configurações da aula",
        },
      });
      toast.success("Alterações salvas com sucesso!");
      refetchLessons();
      qc.invalidateQueries({ queryKey: qk.modules(true) });
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar aula");
    } finally {
      setIsSaving(false);
    }
  }

  // Helper para upload de mídia com fallback de bucket (content-materials -> pdfs)
  async function uploadToMaterialsStorage(filePath: string, file: File) {
    let bucketName = "content-materials";
    let { data, error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, { upsert: true });

    if (error && (error.message?.includes("Bucket not found") || (error as any).statusCode === "404" || (error as any).error === "Bucket not found")) {
      bucketName = "pdfs";
      const res = await supabase.storage
        .from(bucketName)
        .upload(filePath, file, { upsert: true });
      if (res.error) throw res.error;
      data = res.data;
    } else if (error) {
      throw error;
    }

    const { data: publicUrlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(data!.path);

    return publicUrlData.publicUrl;
  }

  // Handle PDF Upload
  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      toast.error("Por favor, selecione um arquivo no formato PDF.");
      return;
    }

    setIsUploadingPdf(true);
    try {
      const fileName = `lessons/${lessonId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
      const publicUrl = await uploadToMaterialsStorage(fileName, file);

      setFormData((prev: any) => ({ ...prev, pdf_url: publicUrl }));
      toast.success("PDF enviado com sucesso!");
    } catch (err: any) {
      toast.error("Erro ao enviar PDF: " + (err.message || "Erro de armazenamento"));
    } finally {
      setIsUploadingPdf(false);
    }
  }

  // Handle Illustration Image Upload
  async function handleIllustrationImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Por favor, selecione um arquivo de imagem válido (PNG, JPG, WebP).");
      return;
    }

    setIsUploadingImage(true);
    try {
      const fileName = `illustrations/${lessonId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
      const publicUrl = await uploadToMaterialsStorage(fileName, file);

      setSituationForm((prev) => ({ ...prev, image_url: publicUrl }));
      toast.success("Imagem enviada com sucesso!");
    } catch (err: any) {
      toast.error("Erro ao enviar imagem: " + (err.message || "Erro de armazenamento"));
    } finally {
      setIsUploadingImage(false);
    }
  }

  const addExplanationItem = () => {
    setSituationForm((prev) => ({
      ...prev,
      explanations: [...prev.explanations, { title: "", description: "" }],
    }));
  };

  const removeExplanationItem = (index: number) => {
    setSituationForm((prev) => ({
      ...prev,
      explanations: prev.explanations.filter((_, i) => i !== index),
    }));
  };

  const updateExplanationItem = (index: number, field: "title" | "description", value: string) => {
    setSituationForm((prev) => {
      const copy = [...prev.explanations];
      copy[index] = { ...copy[index], [field]: value };
      return { ...prev, explanations: copy };
    });
  };

  // Handle Situation / Illustration Create/Update
  async function handleSaveSituation() {
    if (!situationForm.title.trim()) {
      toast.error("O título da ilustração é obrigatório.");
      return;
    }

    const validExplanations = situationForm.explanations.filter(
      (exp) => exp.title.trim() || exp.description.trim()
    );

    const payload = {
      title: situationForm.title.trim(),
      scenario: situationForm.description.trim(),
      description: situationForm.description.trim(),
      image_url: situationForm.image_url.trim() || null,
      caption: situationForm.caption.trim() || null,
      explanations: validExplanations,
      key_point: situationForm.key_point.trim() || null,
      explanation: situationForm.key_point.trim() || null,
    };

    try {
      if (editingSituation?.id) {
        await updateSituationFn({
          data: {
            id: editingSituation.id,
            updates: payload,
          },
        });
        toast.success("Ilustração atualizada com sucesso!");
      } else {
        await createSituationFn({
          data: {
            lesson_id: lessonId,
            situation: {
              ...payload,
              order_index: (situations?.length || 0) + 1,
            },
          },
        });
        toast.success("Ilustração adicionada com sucesso!");
      }
      setEditingSituation(null);
      setSituationForm({
        title: "",
        description: "",
        image_url: "",
        caption: "",
        explanations: [{ title: "", description: "" }],
        key_point: "",
      });
      refetchSituations();
    } catch (err: any) {
      toast.error("Erro ao salvar ilustração: " + (err.message || ""));
    }
  }

  async function handleDeleteSituation(id: string) {
    if (!confirm("Deseja realmente excluir esta situação?")) return;
    try {
      await deleteSituationFn({ data: { id } });
      toast.success("Situação removida.");
      refetchSituations();
    } catch (err: any) {
      toast.error("Erro ao excluir situação.");
    }
  }

  // Section Status Calculators
  const getVideoStatus = (): SectionStatus => {
    if (formData?.video_url && extractYoutubeId(formData.video_url)) return "configured";
    if (formData?.video_url) return "attention";
    return "not_configured";
  };

  const getSituationsStatus = (): SectionStatus => {
    if (situations && situations.length > 0) return "configured";
    return "not_configured";
  };

  const getTextStatus = (): SectionStatus => {
    if (formData?.content_md && formData.content_md.trim().length > 20) return "configured";
    if (formData?.content_md && formData.content_md.trim().length > 0) return "attention";
    return "not_configured";
  };

  const getPdfStatus = (): SectionStatus => {
    if (formData?.pdf_url) return "configured";
    return "not_configured";
  };

  const getIllustrationsStatus = (): SectionStatus => {
    if (illustrations && illustrations.length > 0) return "configured";
    return "not_configured";
  };

  return (
    <div className="flex flex-1 h-full w-full overflow-hidden bg-background">
      {/* Left Tree Sidebar */}
      <CmsSidebar currentModuleId={moduleId} currentLessonId={lessonId} />

      {/* Main Workspace */}
      <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-8">
        {!module || !lesson || !formData ? (
          <div className="p-12 text-center text-muted-foreground font-semibold flex items-center justify-center gap-2">
            <Loader2 className="size-5 animate-spin text-primary" />
            <span>Carregando dados da aula...</span>
          </div>
        ) : (
          <div className="space-y-8">
        {/* Top Breadcrumbs & Header */}
        <div className="space-y-4">
          <CmsBreadcrumb
            items={[
              { label: "Módulos", href: "/admin/modules" },
              { label: module.title, href: `/admin/modules/${moduleId}/edit` },
              { label: lesson.title, active: true },
            ]}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-6">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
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
                  {formData.status === "published" ? "🟢 Publicada" : "🟡 Rascunho"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground font-medium">
                Módulo: <strong>{module.title}</strong> • Ordem: Aula {formData.order_index}
              </p>
            </div>

            {/* Header Contextual Actions */}
            <div className="flex items-center gap-2">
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
                className="rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-xs shadow-sm gap-1.5"
              >
                <Save className="size-3.5" /> Salvar Alterações
              </Button>
            </div>
          </div>
        </div>

        {/* 2-COLUMN RESPONSIVE SECTIONS GRID */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Layers className="size-4 text-primary" /> Seções da Aula
            </h3>
            <span className="text-xs text-muted-foreground font-semibold">
              Selecione "Editar" na seção desejada para modificar seu conteúdo.
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {/* 1. VÍDEO DA AULA */}
            <CmsSectionCard
              icon={Video}
              iconColor="text-primary bg-primary/10"
              title="Vídeo da Aula"
              subtitle="Conteúdo audiovisual principal hospedado no YouTube"
              status={getVideoStatus()}
              statusText={getVideoStatus() === "configured" ? "YouTube Configurado" : "Sem Vídeo"}
              summaryInfo={
                formData.video_url ? (
                  <div className="space-y-1">
                    <span className="font-extrabold block truncate">{formData.video_url}</span>
                    <span className="text-[10px] text-muted-foreground block">
                      ● Conclusão automática ativada (quando restarem ~2 minutos)
                    </span>
                  </div>
                ) : (
                  <span className="text-muted-foreground italic">Nenhum URL de vídeo cadastrado.</span>
                )
              }
              onEdit={() => setActiveEditor("video")}
              onPreview={() => setStudentPreviewOpen(true)}
            />

            {/* 2. SITUAÇÕES DO DIA A DIA */}
            <CmsSectionCard
              icon={HelpCircle}
              iconColor="text-blue-500 bg-blue-500/10"
              title="Situações Práticas do Dia a Dia"
              subtitle="Casos práticos e cenários do cotidiano para fixação"
              status={getSituationsStatus()}
              statusText={situations?.length ? `${situations.length} Situações` : "Nenhuma Situação"}
              summaryInfo={
                situations?.length ? (
                  <div className="space-y-1">
                    <span className="font-bold block">{situations.length} situação(ões) cadastrada(s)</span>
                    <span className="text-[10px] text-muted-foreground block">
                      Ex: {situations[0]?.title}
                    </span>
                  </div>
                ) : (
                  <span className="text-muted-foreground italic">Nenhuma situação prática cadastrada.</span>
                )
              }
              onEdit={() => setActiveEditor("situations")}
              onPreview={() => setStudentPreviewOpen(true)}
            />

            {/* 3. CONTEÚDO EDUCACIONAL */}
            <CmsSectionCard
              icon={FileText}
              iconColor="text-amber-500 bg-amber-500/10"
              title="Texto Educacional"
              subtitle="Material escrito complementar formatado em editor visual"
              status={getTextStatus()}
              statusText={getTextStatus() === "configured" ? "Texto Cadastrado" : "Sem Texto"}
              summaryInfo={
                formData.content_md ? (
                  <div className="space-y-1">
                    <span className="font-bold block line-clamp-2">
                      {formData.content_md.replace(/<[^>]*>?/gm, "").slice(0, 120)}...
                    </span>
                  </div>
                ) : (
                  <span className="text-muted-foreground italic">Nenhum texto educacional cadastrado.</span>
                )
              }
              onEdit={() => setActiveEditor("text")}
              onPreview={() => setStudentPreviewOpen(true)}
            />

            {/* 4. MATERIAL EM PDF */}
            <CmsSectionCard
              icon={FileDown}
              iconColor="text-purple-500 bg-purple-500/10"
              title="Material em PDF"
              subtitle="Documento PDF para leitura com validação ao final"
              status={getPdfStatus()}
              statusText={getPdfStatus() === "configured" ? "PDF Anexado" : "Sem PDF"}
              summaryInfo={
                formData.pdf_url ? (
                  <div className="space-y-1">
                    <span className="font-extrabold block truncate">{formData.pdf_url}</span>
                    <span className="text-[10px] text-muted-foreground block">
                      ● Leitura obrigatória até a última página para liberar a etapa
                    </span>
                  </div>
                ) : (
                  <span className="text-muted-foreground italic">Nenhum arquivo PDF enviado.</span>
                )
              }
              onEdit={() => setActiveEditor("pdf")}
              onPreview={() => setStudentPreviewOpen(true)}
            />
          </div>
        </div>

        {/* ========================================== */}
        {/* FOCUSED SECTION OVERLAY EDITORS (DIALOGS)  */}
        {/* ========================================== */}

        {/* 1. EDIT METADATA OVERLAY */}
        <Dialog open={activeEditor === "metadata"} onOpenChange={(open) => !open && setActiveEditor(null)}>
          <DialogContent className="max-w-xl rounded-3xl p-6 space-y-4">
            <DialogHeader>
              <DialogTitle className="text-lg font-black flex items-center gap-2">
                <Pencil className="size-5 text-primary" /> Editar Dados da Aula
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="grid gap-2">
                <Label htmlFor="title" className="text-xs font-extrabold">Título da Aula</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="slug" className="text-xs font-extrabold">Slug (URL)</Label>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="rounded-xl text-xs h-9 font-mono"
                />
              </div>

              <div className="grid gap-2">
                <Label className="text-xs font-extrabold">Status de Publicação</Label>
                <Select
                  value={formData.status}
                  onValueChange={(val) => setFormData({ ...formData, status: val as any })}
                >
                  <SelectTrigger className="rounded-xl text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="draft">🟡 Rascunho</SelectItem>
                    <SelectItem value="published">🟢 Publicado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
              <Button variant="ghost" onClick={() => setActiveEditor(null)} className="rounded-full text-xs font-bold">
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  handleSaveLesson();
                  setActiveEditor(null);
                }}
                className="rounded-full bg-primary font-bold text-xs px-5"
              >
                Salvar Alterações
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* 2. EDIT VIDEO OVERLAY */}
        <Dialog open={activeEditor === "video"} onOpenChange={(open) => !open && setActiveEditor(null)}>
          <DialogContent className="max-w-2xl rounded-3xl p-6 space-y-4">
            <DialogHeader>
              <DialogTitle className="text-lg font-black flex items-center gap-2">
                <Video className="size-5 text-primary" /> Editar Vídeo da Aula
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="grid gap-2">
                <Label htmlFor="video_url" className="text-xs font-extrabold">URL do Vídeo (YouTube)</Label>
                <Input
                  id="video_url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={formData.video_url}
                  onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
                  className="rounded-xl text-xs h-9 font-mono"
                />
              </div>

              {formData.video_url && extractYoutubeId(formData.video_url) && (
                <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-md">
                  <iframe
                    src={toYoutubeEmbedUrl(formData.video_url)!}
                    title="Preview do Vídeo"
                    className="w-full h-full border-0"
                    allowFullScreen
                  />
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-muted/30 border border-border text-xs text-muted-foreground space-y-1">
                <span className="font-extrabold text-foreground block">Regra de Conclusão:</span>
                <p>
                  A aula será automaticamente validada e concluída para o aluno quando restarem aproximadamente 2 minutos do vídeo.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
              <Button variant="ghost" onClick={() => setActiveEditor(null)} className="rounded-full text-xs font-bold">
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  handleSaveLesson();
                  setActiveEditor(null);
                }}
                className="rounded-full bg-primary font-bold text-xs px-5"
              >
                Salvar Alterações
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* 3. EDIT ILUSTRAÇÕES / SITUAÇÕES OVERLAY */}
        <Dialog open={activeEditor === "situations"} onOpenChange={(open) => !open && setActiveEditor(null)}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto rounded-3xl p-6 space-y-4">
            <DialogHeader>
              <DialogTitle className="text-lg font-black flex items-center gap-2">
                <ImageIcon className="size-5 text-primary" /> Gerenciar Ilustrações Educativas
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {/* Existing Illustrations List as Cards */}
              <div className="space-y-3">
                {situations?.map((sit, idx) => (
                  <div key={sit.id} className="p-4 rounded-2xl border border-border bg-card flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="size-5 rounded-full bg-primary/10 text-primary text-[11px] font-black flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <h5 className="font-extrabold text-sm text-foreground">{sit.title}</h5>
                      </div>
                      {(sit as any).scenario && (
                        <p className="text-xs text-muted-foreground pl-7 line-clamp-1">{(sit as any).scenario}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingSituation(sit);
                          const exps = (sit as any).explanations?.length
                            ? (sit as any).explanations
                            : (sit as any).elements?.length
                            ? (sit as any).elements.map((e: any) => ({ title: e.name, description: e.info }))
                            : [{ title: "", description: "" }];
                          setSituationForm({
                            title: sit.title || "",
                            description: (sit as any).scenario || (sit as any).description || "",
                            image_url: sit.image_url || "",
                            caption: (sit as any).caption || "",
                            explanations: exps,
                            key_point: (sit as any).key_point || (sit as any).explanation || "",
                          });
                        }}
                        className="size-8 rounded-full"
                      >
                        <Pencil className="size-3.5 text-primary" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteSituation(sit.id)}
                        className="size-8 rounded-full text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Illustration Form */}
              <div className="p-5 rounded-2xl border border-border/80 bg-muted/20 space-y-4">
                <h5 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-primary" />
                  {editingSituation ? "Editar Ilustração" : "+ Nova Ilustração Educativa"}
                </h5>

                <div className="space-y-3">
                  <div className="grid gap-1.5">
                    <Label className="text-xs font-extrabold">Título da Ilustração</Label>
                    <Input
                      placeholder="Ex: Primeiros Socorros na Hemorragia Externa"
                      value={situationForm.title}
                      onChange={(e) => setSituationForm({ ...situationForm, title: e.target.value })}
                      className="rounded-xl text-xs h-9"
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs font-extrabold">Descrição / Contexto</Label>
                    <Textarea
                      placeholder="Contextualização resumida do cenário ou objetivo da peça visual..."
                      value={situationForm.description}
                      onChange={(e) => setSituationForm({ ...situationForm, description: e.target.value })}
                      className="rounded-xl text-xs min-h-[60px]"
                    />
                  </div>

                  {/* Image Upload / URL */}
                  <div className="grid gap-1.5">
                    <Label className="text-xs font-extrabold">Imagem da Ilustração</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="URL da Imagem ou selecione um arquivo..."
                        value={situationForm.image_url}
                        onChange={(e) => setSituationForm({ ...situationForm, image_url: e.target.value })}
                        className="rounded-xl text-xs h-9 font-mono"
                      />
                      <label className="cursor-pointer">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleIllustrationImageUpload}
                          disabled={isUploadingImage}
                          className="hidden"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isUploadingImage}
                          className="rounded-xl text-xs font-bold gap-1 h-9 px-3 shrink-0"
                          asChild
                        >
                          <span>
                            {isUploadingImage ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5 text-primary" />}
                            Upload
                          </span>
                        </Button>
                      </label>
                    </div>
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs font-extrabold">Legenda (Opcional)</Label>
                    <Input
                      placeholder="Ex: Figura 1 — Sequência de atendimento inicial"
                      value={situationForm.caption}
                      onChange={(e) => setSituationForm({ ...situationForm, caption: e.target.value })}
                      className="rounded-xl text-xs h-9"
                    />
                  </div>

                  {/* Explanations Dynamic List */}
                  <div className="space-y-2 pt-2 border-t border-border/60">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-extrabold text-foreground">
                        Explicações Numéricas (O que está acontecendo?)
                      </Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={addExplanationItem}
                        className="h-7 text-xs font-bold text-primary gap-1 px-2.5 rounded-full"
                      >
                        <Plus className="size-3" /> Adicionar explicação
                      </Button>
                    </div>

                    <div className="space-y-2">
                      {situationForm.explanations.map((exp, expIdx) => (
                        <div key={expIdx} className="p-3 rounded-xl border border-border/70 bg-card space-y-2 relative">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase text-primary">
                              Item {(expIdx + 1).toString().padStart(2, "0")}
                            </span>
                            {situationForm.explanations.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeExplanationItem(expIdx)}
                                className="text-muted-foreground hover:text-destructive text-xs"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            )}
                          </div>
                          <Input
                            placeholder="Título do ponto (ex: Compressão Direta)"
                            value={exp.title}
                            onChange={(e) => updateExplanationItem(expIdx, "title", e.target.value)}
                            className="rounded-lg text-xs h-8"
                          />
                          <Textarea
                            placeholder="Pequena explicação objetiva..."
                            value={exp.description}
                            onChange={(e) => updateExplanationItem(expIdx, "description", e.target.value)}
                            className="rounded-lg text-xs min-h-[50px]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Key Point Box */}
                  <div className="grid gap-1.5 pt-2 border-t border-border/60">
                    <Label className="text-xs font-extrabold text-[#E53935]">
                      💡 Ponto Importante (Mensagem Essencial)
                    </Label>
                    <Textarea
                      placeholder="Informação essencial e aviso crítico sobre esta ilustração..."
                      value={situationForm.key_point}
                      onChange={(e) => setSituationForm({ ...situationForm, key_point: e.target.value })}
                      className="rounded-xl text-xs min-h-[60px]"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  {editingSituation && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingSituation(null);
                        setSituationForm({
                          title: "",
                          description: "",
                          image_url: "",
                          caption: "",
                          explanations: [{ title: "", description: "" }],
                          key_point: "",
                        });
                      }}
                      className="rounded-full text-xs font-bold"
                    >
                      Cancelar Edição
                    </Button>
                  )}
                  <Button onClick={handleSaveSituation} size="sm" className="rounded-full bg-primary text-white font-bold text-xs">
                    {editingSituation ? "Atualizar Ilustração" : "Salvar Ilustração"}
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
              <Button onClick={() => setActiveEditor(null)} className="rounded-full bg-primary font-bold text-xs px-5">
                Concluir
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* 4. EDIT TEXT CONTENT OVERLAY (RICH TEXT EDITOR) */}
        <Dialog open={activeEditor === "text"} onOpenChange={(open) => !open && setActiveEditor(null)}>
          <DialogContent className="max-w-4xl max-h-[88vh] overflow-y-auto rounded-3xl p-6 space-y-4">
            <DialogHeader>
              <DialogTitle className="text-lg font-black flex items-center gap-2">
                <FileText className="size-5 text-amber-500" /> Editar Texto Educacional
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <p className="text-xs text-muted-foreground">
                Edite o texto educacional em um editor visual moderno (Rich Text Editor). Não é necessário escrever tags HTML ou marcações manuais.
              </p>

              <RichTextEditor
                content={formData.content_md}
                onChange={(html) => setFormData({ ...formData, content_md: html })}
                placeholder="Escreva o texto pedagógico completo da aula aqui..."
                minHeight="320px"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
              <Button variant="ghost" onClick={() => setActiveEditor(null)} className="rounded-full text-xs font-bold">
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  handleSaveLesson();
                  setActiveEditor(null);
                }}
                className="rounded-full bg-primary font-bold text-xs px-5"
              >
                Salvar Alterações
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* 5. EDIT PDF OVERLAY */}
        <Dialog open={activeEditor === "pdf"} onOpenChange={(open) => !open && setActiveEditor(null)}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto rounded-3xl p-6 space-y-4">
            <DialogHeader>
              <DialogTitle className="text-lg font-black flex items-center gap-2">
                <FileDown className="size-5 text-purple-500" /> Configurar Material em PDF
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="grid gap-2">
                <Label className="text-xs font-extrabold">Upload de Arquivo PDF</Label>
                <div className="flex items-center gap-3">
                  <Input
                    type="file"
                    accept="application/pdf"
                    onChange={handlePdfUpload}
                    disabled={isUploadingPdf}
                    className="rounded-xl text-xs file:mr-3 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-primary/10 file:text-primary"
                  />
                  {isUploadingPdf && <Loader2 className="size-4 animate-spin text-primary shrink-0" />}
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="pdf_url" className="text-xs font-extrabold">URL do PDF</Label>
                <Input
                  id="pdf_url"
                  placeholder="https://..."
                  value={formData.pdf_url}
                  onChange={(e) => setFormData({ ...formData, pdf_url: e.target.value })}
                  className="rounded-xl text-xs h-9 font-mono"
                />
              </div>

              {formData.pdf_url && (
                <div className="space-y-2">
                  <Label className="text-xs font-extrabold">Pré-visualização do PDF</Label>
                  <div className="h-80 border rounded-2xl overflow-hidden bg-muted/20">
                    <PdfViewer url={formData.pdf_url} />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
              <Button variant="ghost" onClick={() => setActiveEditor(null)} className="rounded-full text-xs font-bold">
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  handleSaveLesson();
                  setActiveEditor(null);
                }}
                className="rounded-full bg-primary font-bold text-xs px-5"
              >
                Salvar Alterações
              </Button>
            </div>
          </DialogContent>
        </Dialog>

      {/* STUDENT PREVIEW MODAL */}
      <CmsStudentPreviewModal
        open={studentPreviewOpen}
        onOpenChange={setStudentPreviewOpen}
        lessonTitle={lesson.title}
        moduleTitle={module.title}
        videoUrl={formData.video_url}
        pdfUrl={formData.pdf_url}
        contentMd={formData.content_md}
        situations={situations || []}
      />
      </div>
      )}
    </div>
    </div>
  );
}

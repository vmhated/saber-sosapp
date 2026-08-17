import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useModules, useLessons } from "@/hooks/use-platform";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { 
  Save, Eye, ArrowLeft, Loader2, Play, AlertCircle, CheckCircle2,
  FileText, Video, HelpCircle, Layout, Trash2, ChevronRight, History, Plus,
  Image as ImageIcon, Pencil, X, Save as SaveIcon, Upload
} from "lucide-react";


import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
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
  createLessonSubtopic,
  updateLessonSubtopic
} from "@/lib/cms.functions";


import { Markdown } from "@/components/Markdown";
import { RichTextEditor } from "@/components/RichTextEditor";
import { qk, fetchLessonSituations, fetchLessonIllustrations, fetchLessonSections, fetchLessonSubtopics } from "@/lib/queries";
import { extractYoutubeId, normalizeYoutubeUrl, toYoutubeEmbedUrl } from "@/lib/youtube";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { PdfViewer } from "@/components/PdfViewer";


export const Route = createFileRoute("/_authenticated/admin/modules/$moduleId/lessons/$lessonId/edit")({
  component: AdminLessonEditPage,
});

function AdminLessonEditPage() {
  const { moduleId, lessonId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: modules } = useModules(true);
  const { data: lessons } = useLessons(moduleId, true);
  
  const updateLessonFn = useServerFn(updateLesson);
  const getYoutubeFn = useServerFn(getYoutubeMetadata);

  const createSituationFn = useServerFn(createLessonSituation);
  const updateSituationFn = useServerFn(updateLessonSituation);
  const deleteSituationFn = useServerFn(deleteLessonSituation);

  const createIllustrationFn = useServerFn(createLessonIllustration);
  const updateIllustrationFn = useServerFn(updateLessonIllustration);
  const deleteIllustrationFn = useServerFn(deleteLessonIllustration);
  
  const createSectionFn = useServerFn(createLessonSection);
  const updateSectionFn = useServerFn(updateLessonSection);
  const deleteSectionFn = useServerFn(deleteLessonSection);

  const createSubtopicFn = useServerFn(createLessonSubtopic);
  const updateSubtopicFn = useServerFn(updateLessonSubtopic);


  const module = modules?.find(m => m.id === moduleId);
  const lesson = lessons?.find(l => l.id === lessonId);

  // Situations query
  const { data: situations, isLoading: loadingSituations } = useQuery({
    queryKey: ["admin-lesson-situations", lessonId],
    queryFn: () => fetchLessonSituations(lessonId),
    enabled: !!lessonId
  });

  // Illustrations query
  const { data: illustrations, isLoading: loadingIllustrations } = useQuery({
    queryKey: qk.illustrations(lessonId),
    queryFn: () => fetchLessonIllustrations(lessonId),
    enabled: !!lessonId
  });

  // Sections query
  const { data: sections, isLoading: loadingSections } = useQuery({
    queryKey: qk.lessonSections(lessonId),
    queryFn: () => fetchLessonSections(lessonId),
    enabled: !!lessonId
  });


  const [formData, setFormData] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [youtubeMetadata, setYoutubeMetadata] = useState<any>(null);
  const [youtubeError, setYoutubeError] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  
  // Situation editing state
  const [editingSituation, setEditingSituation] = useState<any>(null);
  const [isEditingHotspots, setIsEditingHotspots] = useState(false);
  
  // Illustration editing state
  const [editingIllustration, setEditingIllustration] = useState<any>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [pdfTab, setPdfTab] = useState<"upload" | "external">("upload");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ((window as any).pdfjsLib) return;

    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.async = true;
    script.onload = () => {
      const pdfjsLib = (window as any).pdfjsLib;
      pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    };
    document.body.appendChild(script);
  }, []);

  const formatBytes = (bytes: number, decimals = 2) => {
    if (!bytes) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPdf(true);
    try {
      let pagesCount = 1;
      const arrayBuffer = await file.arrayBuffer();
      if ((window as any).pdfjsLib) {
        const pdfjsLib = (window as any).pdfjsLib;
        try {
          const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
          const pdfDoc = await loadingTask.promise;
          pagesCount = pdfDoc.numPages;
        } catch (err) {
          console.error("Erro ao extrair número de páginas do PDF:", err);
        }
      }

      const fileExt = file.name.split('.').pop();
      const filePath = `${lessonId}/${Date.now()}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from('pdfs')
        .upload(filePath, file);

      if (error) throw error;

      setFormData({
        ...formData,
        pdf_url: `pdfs/${filePath}`,
        pdf_pages: pagesCount,
        materials: {
          pdf_file_name: file.name,
          pdf_file_size: file.size,
          pdf_origin: 'upload',
          pdf_updated_at: new Date().toISOString()
        }
      });
      setIsDirty(true);
      toast.success("PDF enviado com sucesso!");
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao enviar PDF: " + err.message);
    } finally {
      setIsUploadingPdf(false);
    }
  };

  const handlePreviewPdf = async () => {
    if (!formData?.pdf_url) return;
    
    if (formData.pdf_url.startsWith("http://") || formData.pdf_url.startsWith("https://")) {
      setPreviewUrl(formData.pdf_url);
      setPreviewOpen(true);
      return;
    }

    try {
      let filePath = formData.pdf_url;
      if (filePath.startsWith("pdfs/")) {
        filePath = filePath.replace("pdfs/", "");
      }
      
      const { data, error } = await supabase.storage
        .from('pdfs')
        .createSignedUrl(filePath, 3600);
        
      if (error || !data?.signedUrl) throw error || new Error("URL vazia");
      
      setPreviewUrl(data.signedUrl);
      setPreviewOpen(true);
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao gerar link de visualização do PDF: " + err.message);
    }
  };

  const handleAddSituation = async () => {
    try {
      const res = await createSituationFn({
        data: {
          lesson_id: lessonId,
          situation: {
            title: "Nova Situação Prática",
            scenario: "Descreva o cenário aqui...",
            elements: [],
            order_index: (situations?.length || 0) + 1
          }
        }
      });
      toast.success("Situação criada.");
      qc.invalidateQueries({ queryKey: ["admin-lesson-situations", lessonId] });
      setEditingSituation(res);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleSaveSituation = async () => {
    if (!editingSituation) return;
    try {
      await updateSituationFn({
        data: {
          id: editingSituation.id,
          updates: editingSituation
        }
      });
      toast.success("Situação salva!");
      qc.invalidateQueries({ queryKey: ["admin-lesson-situations", lessonId] });
      setEditingSituation(null);
      setIsEditingHotspots(false);
    } catch (err: any) {
      toast.error(err.message);
    }
  };



  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `${lessonId}/${Math.random()}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from('illustrations')
        .upload(filePath, file);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('illustrations')
        .getPublicUrl(filePath);

      setEditingIllustration((prev: any) => ({ ...prev, image_url: publicUrl }));
      toast.success("Imagem enviada com sucesso!");
    } catch (err: any) {
      toast.error("Erro no upload: " + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddIllustration = () => {
    setEditingIllustration({
      title: "",
      description: "",
      image_url: "",
      order_index: (illustrations?.length || 0) + 1
    });
  };

  const handleSaveIllustration = async () => {
    if (!editingIllustration) return;
    if (!editingIllustration.image_url) {
      toast.error("A imagem é obrigatória.");
      return;
    }
    
    try {
      if (editingIllustration.id) {
        await updateIllustrationFn({
          data: {
            id: editingIllustration.id,
            updates: editingIllustration
          }
        });
      } else {
        await createIllustrationFn({
          data: {
            lesson_id: lessonId,
            illustration: editingIllustration
          }
        });
      }
      toast.success("Ilustração salva!");
      qc.invalidateQueries({ queryKey: qk.illustrations(lessonId) });
      setEditingIllustration(null);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDeleteIllustration = async (id: string) => {
    if (!confirm("Excluir esta ilustração?")) return;
    try {
      await deleteIllustrationFn({ data: { id } });
      toast.success("Removida.");
      qc.invalidateQueries({ queryKey: qk.illustrations(lessonId) });
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDeleteSituation = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir esta situação?")) return;
    try {
      await deleteSituationFn({ data: { id } });
      toast.success("Situação removida.");
      qc.invalidateQueries({ queryKey: ["admin-lesson-situations", lessonId] });
      qc.invalidateQueries({ queryKey: qk.history() });
    } catch (err: any) {
      toast.error(err.message);
    }
  };



  // Prevenção de saída com alterações não salvas
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);


  useEffect(() => {
    if (lesson && !formData) {
      setFormData({
        title: lesson.title || "",
        slug: lesson.slug || "",
        description: lesson.description || "",
        status: lesson.status || "draft",
        kind: lesson.kind || "video",
        video_url: lesson.video_url || "",
        content_md: lesson.content_md || "",
        pdf_url: lesson.pdf_url || "",
        pdf_pages: lesson.pdf_pages || null,
        pdf_download_allowed: lesson.pdf_download_allowed !== false,
        pdf_last_page_min_seconds: lesson.pdf_last_page_min_seconds ?? 30,
        materials: lesson.materials || [],
        order_index: lesson.order_index || 0,
      });
    }
  }, [lesson, formData]);

  // Validation
  useEffect(() => {
    if (!formData?.video_url) {
      setYoutubeMetadata(null);
      setYoutubeError(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsValidating(true);
      try {
        const meta = await getYoutubeFn({ data: { url: formData.video_url } });
        setYoutubeMetadata(meta);
        setYoutubeError(null);
      } catch (err: any) {
        setYoutubeError(err.message);
        setYoutubeMetadata(null);
      } finally {
        setIsValidating(false);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [formData?.video_url]);

  const handleSave = async (isPublish = false) => {
    if (!formData || isSaving) return;

    const rawVideo = (formData.video_url ?? "").trim();
    if (rawVideo && !extractYoutubeId(rawVideo)) {
      toast.error("Não foi possível atualizar o vídeo. Link do YouTube inválido.");
      return;
    }
    if (rawVideo && isValidating) {
      toast.error("Aguarde a validação do link do vídeo terminar.");
      return;
    }

    setIsSaving(true);
    try {
      const updates = { ...formData, video_url: rawVideo ? normalizeYoutubeUrl(rawVideo) : null };
      if (isPublish) updates.status = "published";
      const saved: any = await updateLessonFn({ data: { id: lessonId, updates, summary: isPublish ? "Publicação" : "Atualização" } });

      // Reflete exatamente o que o banco retornou, preservando campos PDF
      if (saved) {
        setFormData((prev: any) => ({
          ...prev,
          ...updates,
          video_url: saved.video_url ?? "",
          pdf_url: saved.pdf_url ?? prev.pdf_url ?? "",
          pdf_pages: saved.pdf_pages ?? prev.pdf_pages ?? null,
          pdf_download_allowed: saved.pdf_download_allowed !== false,
          pdf_last_page_min_seconds: saved.pdf_last_page_min_seconds ?? prev.pdf_last_page_min_seconds ?? 30,
          materials: saved.materials ?? prev.materials ?? [],
        }));
      }
      setIsDirty(false);
      toast.success(isPublish ? "Aula publicada!" : (rawVideo || lesson?.video_url ? "Vídeo atualizado com sucesso." : "Alterações salvas!"));

      // Invalida TODAS as listas de aulas (admin e aluno) e módulos
      await qc.invalidateQueries({ queryKey: ["lessons"] });
      await qc.invalidateQueries({ queryKey: ["modules"] });
      qc.invalidateQueries({ queryKey: qk.history() });
    } catch (err: any) {
      toast.error(err?.message || "Não foi possível atualizar o vídeo. Tente novamente.");
    } finally {
      setIsSaving(false);
    }
  };


  if (!module || !lesson) return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin size-8" /></div>;
  if (!formData) return null;

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      {/* Fixed Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border/50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate({ to: `/admin/modules/${moduleId}/edit` as any })}>
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1">
              CMS Educacional <ChevronRight className="size-3" /> {module.title}
            </div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-lg tracking-tight">{formData.title || "Aula sem título"}</h1>
              <Badge variant={formData.status === 'published' ? 'default' : 'secondary'} className="uppercase text-[10px]">
                {formData.status === 'published' ? 'Publicado' : 'Rascunho'}
              </Badge>
            </div>
          </div>
        </div>
        <div className="absolute left-1/2 -translate-x-1/2 hidden md:block">
           <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-muted-foreground/50">Editando aula</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold uppercase tracking-widest">{isDirty ? "● Alterações não salvas" : "✓ Salvo"}</div>
            <div className="text-xs text-muted-foreground">Última edição: hoje</div>
          </div>
          <Button variant="outline" onClick={() => window.open(`/modulos/${module.slug}/aula/${lesson.slug}?admin_preview=true`, "_blank")}>
            <Eye className="size-4 mr-2" /> Visualizar como Aluno
          </Button>
          <Button className="bg-[#E53935] hover:bg-[#E53935]/90 rounded-full font-bold px-6" onClick={() => handleSave(true)} disabled={isSaving}>
            {isSaving ? "Salvando..." : "Publicar"}
          </Button>

        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex justify-center p-6">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-8">
          <div className="space-y-8">
            {/* Section 01: Info */}
            <section className="bg-card rounded-3xl p-8 border border-border/50">
              <h2 className="text-xl font-extrabold mb-6">01 — Informações da aula</h2>
              <div className="grid gap-6">
                <div className="grid gap-2">
                  <Label>Título</Label>
                  <Input value={formData.title} onChange={e => {setFormData({...formData, title: e.target.value}); setIsDirty(true)}} />
                </div>
                <div className="grid gap-2">
                  <Label>Descrição Curta (Editor Visual)</Label>
                  <RichTextEditor 
                    content={formData.description} 
                    onChange={html => {setFormData({...formData, description: html}); setIsDirty(true)}}
                    minHeight="120px"
                    placeholder="Uma breve introdução sobre a aula..."
                  />
                </div>
              </div>
            </section>

            {/* Section 02: Content (Rich Text) */}
            <section className="bg-card rounded-3xl p-8 border border-border/50">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-extrabold">02 — Conteúdo textual</h2>
                  <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Escreva e formate o conteúdo educacional</p>
                </div>
              </div>
              
              <RichTextEditor 
                content={formData.content_md} 
                onChange={(html) => {
                  setFormData({...formData, content_md: html});
                  setIsDirty(true);
                }}
                placeholder="Escreva o conteúdo da aula aqui..."
              />
              
              <div className="mt-6 p-6 rounded-2xl bg-accent/30 border border-border/30">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-4">DICA: O preview abaixo mostra como o aluno verá o conteúdo.</p>
                <Markdown source={formData.content_md} />
              </div>
            </section>


            {/* Section: Seções e Subtópicos (NOVO) */}
            <section className="bg-card rounded-3xl p-8 border border-border/50">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-extrabold">03 — Hierarquia de Conteúdo</h2>
                  <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Organize a aula em capítulos e subtópicos detalhados</p>
              </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="rounded-full border-primary/20 text-primary" 
                  onClick={async () => {
                    const nextOrder = sections ? sections.length : 0;
                    await createSectionFn({ 
                      data: {
                        lesson_id: lessonId, 
                        section: {
                          title: "Nova Seção", 
                          order_index: nextOrder,
                          type: "default"
                        }
                      }
                    });
                    qc.invalidateQueries({ queryKey: qk.lessonSections(lessonId) });
                    toast.success("Seção criada");
                  }}
                >
                  <Plus className="size-4 mr-2" /> Adicionar Seção
                </Button>
              </div>

              {loadingSections ? (
                <div className="flex justify-center p-8"><Loader2 className="animate-spin size-6 text-muted-foreground" /></div>
              ) : sections && sections.length > 0 ? (
                <div className="space-y-6">
                  {sections.map((section: any) => (
                    <div key={section.id} className="p-6 rounded-2xl border border-border/50 bg-accent/5 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1">
                          <Layout className="size-4 text-primary" />
                          <Input 
                            className="h-8 font-bold border-none bg-transparent focus-visible:ring-0 px-0 text-base"
                            value={section.title}
                            onChange={(e) => {
                              updateSectionFn({ data: { id: section.id, updates: { title: e.target.value } } });
                            }}
                            onBlur={() => qc.invalidateQueries({ queryKey: qk.lessonSections(lessonId) })}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                           <Button 
                            variant="ghost" 
                            size="icon" 
                            className="size-7 rounded-full text-destructive"
                            onClick={async () => {
                              if(confirm("Deseja excluir esta seção e todos os seus subtópicos?")) {
                                await deleteSectionFn({ data: { id: section.id } });
                                qc.invalidateQueries({ queryKey: qk.lessonSections(lessonId) });
                                toast.success("Seção removida");
                              }
                            }}
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </div>

                      {/* Subtopics */}
                      <div className="pl-6 border-l-2 border-primary/10 space-y-4">
                        {section.subtopics?.map((subtopic: any) => (
                          <div key={subtopic.id} className="space-y-2">
                            <div className="flex items-center gap-2">
                              <ChevronRight className="size-3 text-muted-foreground" />
                              <Input 
                                className="h-7 text-xs font-bold border-none bg-transparent focus-visible:ring-0 px-0 uppercase tracking-wider"
                                value={subtopic.title}
                                onChange={(e) => updateSubtopicFn({ data: { id: subtopic.id, updates: { title: e.target.value } } })}
                                onBlur={() => qc.invalidateQueries({ queryKey: qk.lessonSections(lessonId) })}
                              />
                            </div>
                            <RichTextEditor 
                              content={subtopic.content_html || ""}
                              onChange={(html) => updateSubtopicFn({ data: { id: subtopic.id, updates: { content_html: html } } })}
                              minHeight="100px"
                              placeholder="Conteúdo do subtópico..."
                            />
                          </div>
                        ))}
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-7 text-[10px] font-bold uppercase text-primary hover:bg-primary/10 rounded-full"
                          onClick={async () => {
                            const nextOrder = section.subtopics ? section.subtopics.length : 0;
                            await createSubtopicFn({
                              data: {
                                section_id: section.id,
                                subtopic: {
                                  title: "Novo Subtópico",
                                  slug: `sub-${Date.now()}`,
                                  content_md: "",
                                  order_index: nextOrder
                                }
                              }
                            });
                            qc.invalidateQueries({ queryKey: qk.lessonSections(lessonId) });
                            toast.success("Subtópico adicionado");
                          }}
                        >
                          <Plus className="size-3 mr-1" /> Adicionar Subtópico
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 border-2 border-dashed rounded-3xl text-center space-y-4 bg-accent/5">
                  <Layout className="size-10 text-muted-foreground/20 mx-auto" />
                  <p className="text-sm text-muted-foreground">Esta aula ainda não possui seções organizadas.</p>
                </div>
              )}
            </section>


            {/* Section 04: Illustrations */}
            <section className="bg-card rounded-3xl p-8 border border-border/50">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h2 className="text-xl font-extrabold">04 — Ilustrações</h2>
                  <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Gerencie as imagens explicativas da aula</p>
                </div>
                <Button variant="outline" size="sm" className="rounded-full border-primary/20 text-primary" onClick={handleAddIllustration}>
                  <Plus className="size-4 mr-2" /> Adicionar Ilustração
                </Button>
              </div>
              
              {loadingIllustrations ? (
                <div className="flex justify-center p-8"><Loader2 className="animate-spin size-6 text-muted-foreground" /></div>
              ) : illustrations && illustrations.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-6">
                  {illustrations.map((ill: any) => (
                    <div key={ill.id} className="group relative aspect-square rounded-2xl overflow-hidden border border-border/50 bg-accent/10">
                      <img src={ill.image_url} alt={ill.title} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2 text-center">
                        <p className="text-[10px] font-bold text-white uppercase truncate w-full px-2">{ill.title}</p>
                        <div className="flex gap-2">
                          <Button variant="secondary" size="icon" className="size-7 rounded-full" onClick={() => setEditingIllustration(ill)}>
                            <Pencil className="size-3" />
                          </Button>
                          <Button variant="destructive" size="icon" className="size-7 rounded-full" onClick={() => handleDeleteIllustration(ill.id)}>
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                  <div 
                    className="aspect-square rounded-2xl border-2 border-dashed border-border/50 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-accent/50 transition-colors group"
                    onClick={handleAddIllustration}
                  >
                    <div className="size-8 rounded-full bg-accent flex items-center justify-center text-muted-foreground group-hover:text-primary transition-colors">
                      <Plus className="size-4" />
                    </div>
                    <span className="text-[10px] font-bold uppercase">Nova Imagem</span>
                  </div>
                </div>
              ) : (
                <div 
                  className="mt-6 p-12 border-2 border-dashed rounded-3xl text-center space-y-4 bg-accent/5 cursor-pointer hover:bg-accent/10 transition-colors"
                  onClick={handleAddIllustration}
                >
                  <ImageIcon className="size-12 text-muted-foreground/20 mx-auto" />
                  <p className="text-sm text-muted-foreground max-w-xs mx-auto">Nenhuma ilustração cadastrada. Clique para adicionar.</p>
                </div>
              )}
            </section>

            {/* Section 05: Practical Situations */}
            <section className="bg-card rounded-3xl p-8 border border-border/50">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-extrabold">05 — Situações práticas</h2>
                  <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Cenários interativos para tomada de decisão</p>
                </div>
                <Button variant="outline" size="sm" className="rounded-full border-primary/20 text-primary" onClick={handleAddSituation}>
                  <Plus className="size-4 mr-2" /> Adicionar Situação
                </Button>

              </div>

              {loadingSituations ? (
                <div className="flex justify-center p-8"><Loader2 className="animate-spin size-6 text-muted-foreground" /></div>
              ) : situations && situations.length > 0 ? (
                <div className="space-y-4">
                  {situations.map((sit: any) => (
                    <div key={sit.id} className="p-4 rounded-2xl bg-accent/5 border border-border/50 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                          <HelpCircle className="size-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold">{sit.title}</p>
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">{sit.elements?.length || 0} Elementos interativos</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" className="size-8 rounded-full" onClick={() => setEditingSituation(sit)}>
                          <Pencil className="size-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="size-8 rounded-full text-destructive" onClick={() => handleDeleteSituation(sit.id)}>
                          <Trash2 className="size-3" />
                        </Button>

                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-12 border-2 border-dashed rounded-3xl text-center space-y-4 bg-accent/5">
                  <HelpCircle className="size-12 text-muted-foreground/20 mx-auto" />
                  <p className="text-sm text-muted-foreground max-w-xs mx-auto">Nenhuma situação prática cadastrada para esta aula.</p>
                </div>
              )}
            </section>



            {/* Section 06: PDF */}
            <section className="bg-card rounded-3xl p-8 border border-border/50 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold">06 — Material PDF</h2>
                  <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Apoio de leitura para a aula</p>
                </div>
                
                {/* Method Switcher */}
                <div className="flex border border-border rounded-full p-0.5 bg-muted/20">
                  <Button 
                    type="button"
                    variant={pdfTab === "upload" ? "secondary" : "ghost"}
                    size="sm"
                    className="rounded-full text-xs px-4"
                    onClick={() => setPdfTab("upload")}
                  >
                    Fazer Upload
                  </Button>
                  <Button 
                    type="button"
                    variant={pdfTab === "external" ? "secondary" : "ghost"}
                    size="sm"
                    className="rounded-full text-xs px-4"
                    onClick={() => setPdfTab("external")}
                  >
                    Link Externo
                  </Button>
                </div>
              </div>

              {pdfTab === "upload" ? (
                formData.pdf_url && !formData.pdf_url.startsWith("http") ? (
                  /* PDF Uploaded details card */
                  <div className="p-5 border border-border rounded-2xl bg-muted/10 space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="size-12 rounded-2xl bg-[#E53935]/10 flex items-center justify-center text-[#E53935] shrink-0">
                        <FileText className="size-6" />
                      </div>
                      <div className="space-y-1 flex-1 min-w-0">
                        <h4 className="text-sm font-bold truncate text-foreground">
                          {formData.materials?.pdf_file_name || "material_aula.pdf"}
                        </h4>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground font-semibold">
                          <span>Tamanho: {formData.materials?.pdf_file_size ? formatBytes(formData.materials.pdf_file_size) : "N/D"}</span>
                          <span>Páginas: {formData.pdf_pages || "Não especificado"}</span>
                          <span>Origem: Upload</span>
                        </div>
                        {formData.materials?.pdf_updated_at && (
                          <p className="text-[10px] text-muted-foreground">
                            Atualizado em: {new Date(formData.materials.pdf_updated_at).toLocaleString("pt-BR")}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5 pt-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm" 
                        onClick={handlePreviewPdf} 
                        className="rounded-full text-xs"
                      >
                        <Eye className="size-3.5 mr-1.5" /> Visualizar PDF
                      </Button>
                      
                      <label className="cursor-pointer">
                        <span className="inline-flex items-center justify-center h-9 px-4 rounded-full border border-border bg-background hover:bg-muted/10 text-xs font-medium transition-colors">
                          Substituir Arquivo
                        </span>
                        <input 
                          type="file" 
                          accept=".pdf" 
                          onChange={handlePdfUpload} 
                          className="hidden" 
                        />
                      </label>

                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => {
                          setFormData({
                            ...formData,
                            pdf_url: "",
                            pdf_pages: null,
                            materials: []
                          });
                          setIsDirty(true);
                        }} 
                        className="rounded-full text-xs text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="size-3.5 mr-1.5" /> Remover
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* Drag and Drop Zone */
                  <div className="border-2 border-dashed border-border/80 rounded-2xl p-8 bg-muted/5 text-center space-y-4">
                    {isUploadingPdf ? (
                      <div className="space-y-2">
                        <Loader2 className="animate-spin size-8 text-primary mx-auto" />
                        <p className="text-sm font-semibold text-muted-foreground">Enviando PDF e extraindo páginas...</p>
                      </div>
                    ) : (
                      <>
                        <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-primary">
                          <Upload className="size-6" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-bold">Selecione o arquivo PDF</p>
                          <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                            Tamanho máximo recomendado: 20MB. O número de páginas será detectado automaticamente.
                          </p>
                        </div>
                        <label className="cursor-pointer inline-block">
                          <span className="inline-flex items-center justify-center bg-[#E53935] hover:bg-[#E53935]/90 text-white font-bold text-xs h-9 px-6 rounded-full transition-colors shadow">
                            Selecionar PDF
                          </span>
                          <input 
                            type="file" 
                            accept=".pdf" 
                            onChange={handlePdfUpload} 
                            className="hidden" 
                          />
                        </label>
                      </>
                    )}
                  </div>
                )
              ) : (
                /* External URL section */
                <div className="grid gap-4 p-5 border border-border rounded-2xl bg-muted/10">
                  <div className="grid gap-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">URL do PDF Externo</Label>
                    <Input 
                      placeholder="https://example.com/material.pdf" 
                      value={formData.pdf_url || ""} 
                      onChange={e => {
                        setFormData({
                          ...formData, 
                          pdf_url: e.target.value,
                          materials: {
                            pdf_file_name: e.target.value.split("/").pop() || "pdf_externo.pdf",
                            pdf_origin: 'external',
                            pdf_updated_at: new Date().toISOString()
                          }
                        }); 
                        setIsDirty(true);
                      }} 
                      className="rounded-xl"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Número de Páginas</Label>
                      <Input 
                        type="number" 
                        min={1} 
                        value={formData.pdf_pages || ""} 
                        onChange={e => {
                          setFormData({...formData, pdf_pages: parseInt(e.target.value) || null}); 
                          setIsDirty(true);
                        }} 
                        className="rounded-xl"
                      />
                    </div>

                    <div className="flex items-end">
                      {formData.pdf_url && (
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={handlePreviewPdf} 
                          className="rounded-xl w-full"
                        >
                          <Eye className="size-3.5 mr-1.5" /> Visualizar PDF
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* PDF Settings (Download & Minimum Reading Timer) */}
              <div className="grid gap-4 pt-4 border-t border-border/50">
                <div className="flex items-center justify-between p-4 bg-muted/20 border border-border/50 rounded-2xl">
                  <div className="space-y-0.5">
                    <Label className="font-bold text-sm text-foreground">Permitir Download</Label>
                    <p className="text-xs text-muted-foreground">Se ativo, os alunos poderão fazer o download do arquivo.</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={formData.pdf_download_allowed !== false} 
                    onChange={e => {
                      setFormData({...formData, pdf_download_allowed: e.target.checked}); 
                      setIsDirty(true);
                    }} 
                    className="size-5 rounded border-border text-primary focus:ring-primary accent-[#E53935] cursor-pointer"
                  />
                </div>

                <div className="grid gap-2 p-4 bg-muted/20 border border-border/50 rounded-2xl">
                  <Label className="font-bold text-sm text-foreground">Tempo mínimo na última página (segundos)</Label>
                  <Input 
                    type="number" 
                    min={0} 
                    value={formData.pdf_last_page_min_seconds ?? 30} 
                    onChange={e => {
                      setFormData({...formData, pdf_last_page_min_seconds: parseInt(e.target.value) || 0}); 
                      setIsDirty(true);
                    }} 
                    className="rounded-xl w-full max-w-[200px]"
                  />
                  <p className="text-xs text-muted-foreground">
                    O aluno deve permanecer este tempo na página final para poder concluir o material.
                  </p>
                </div>
              </div>
            </section>


            {/* Section 03: Video */}
            <section className="bg-card rounded-3xl p-8 border border-border/50">
              <h2 className="text-xl font-extrabold mb-6">03 — Vídeo da aula</h2>
              <div className="grid gap-4">
                <Label>YouTube URL</Label>
                <Input
                  value={formData.video_url}
                  placeholder="https://www.youtube.com/watch?v=... , youtu.be/... , /embed/... ou /shorts/..."
                  onChange={e => {setFormData({...formData, video_url: e.target.value}); setIsDirty(true)}}
                />

                {isValidating && (
                  <p className="text-xs text-muted-foreground flex items-center gap-2"><Loader2 className="size-3 animate-spin" /> Validando link...</p>
                )}

                {/* Preview usa exatamente o mesmo videoId que será persistido */}
                {toYoutubeEmbedUrl(formData.video_url) && (
                  <>
                    <p className="text-xs font-bold text-emerald-600 flex items-center gap-2">
                      <CheckCircle2 className="size-3" /> Link válido • ID: {extractYoutubeId(formData.video_url)}
                    </p>
                    <div className="aspect-video bg-black rounded-2xl overflow-hidden mt-2">
                      <iframe
                        key={extractYoutubeId(formData.video_url) ?? "none"}
                        className="w-full h-full"
                        src={toYoutubeEmbedUrl(formData.video_url)!}
                        title="Pré-visualização do vídeo"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  </>
                )}
                {formData.video_url?.trim() && !toYoutubeEmbedUrl(formData.video_url) && !isValidating && (
                  <p className="text-destructive font-bold text-sm">{youtubeError || "Link do YouTube inválido ou não suportado."}</p>
                )}
                {!formData.video_url?.trim() && (
                  <p className="text-xs text-muted-foreground">Deixe vazio para remover o vídeo desta aula.</p>
                )}

              </div>
            </section>
          </div>

          {/* Sticky Sidebar */}
          <aside className="space-y-6">
            <div className="sticky top-24 bg-card rounded-3xl p-8 border border-border/50">
              <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-6">Configurações da Aula</h3>
              <div className="space-y-6">
                <div className="grid gap-2">
                  <Label>Tipo de Aula</Label>
                  <Select value={formData.kind} onValueChange={val => {setFormData({...formData, kind: val}); setIsDirty(true)}}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="video">🎥 Vídeo</SelectItem>
                      <SelectItem value="text">📄 Texto</SelectItem>
                      <SelectItem value="pdf">📂 PDF</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Ordem na Grade</Label>
                  <Input 
                    type="number" 
                    value={formData.order_index} 
                    onChange={e => {setFormData({...formData, order_index: parseInt(e.target.value)}); setIsDirty(true)}} 
                  />
                </div>
                <div className="pt-4 border-t border-border">
                  <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-foreground h-9 text-xs" asChild>
                    <Link to="/admin/content/history" search={{ entityId: lessonId } as any}>
                      <History className="mr-2 size-4" /> Ver Histórico de Versões
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Footer Actions */}
      <footer className="sticky bottom-0 z-50 bg-background/95 backdrop-blur border-t border-border/50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Button variant="ghost" onClick={() => setShowExitConfirm(true)}>
            <Trash2 className="size-4 mr-2" /> Descartar alterações
          </Button>
          <div className="flex items-center gap-2">
            {isDirty ? (
              <span className="text-[10px] font-bold text-[#E53935] flex items-center gap-1 animate-pulse">
                <AlertCircle className="size-3" /> ALTERAÇÕES NÃO SALVAS
              </span>
            ) : (
              <span className="text-[10px] font-bold text-green-500 flex items-center gap-1">
                <CheckCircle2 className="size-3" /> TODAS AS ALTERAÇÕES SALVAS
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-4">
          <Button variant="outline" className="rounded-full px-6 font-bold" onClick={() => handleSave(false)} disabled={isSaving}>
            {isSaving ? <Loader2 className="animate-spin size-4 mr-2" /> : <Save className="size-4 mr-2" />}
            {isSaving ? "Salvando..." : "Salvar rascunho"}
          </Button>
          <Button className="bg-[#E53935] hover:bg-[#E53935]/90 rounded-full px-8 font-bold shadow-lg shadow-red-500/20" onClick={() => handleSave(true)} disabled={isSaving}>
            {isSaving ? "Salvando..." : "Publicar"}
          </Button>
        </div>

      </footer>

      {/* Situation Editor Modal */}
      {editingSituation && (
        <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-4xl max-h-[90vh] rounded-3xl border border-border shadow-2xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-border flex items-center justify-between bg-accent/5">
              <div>
                <h3 className="text-xl font-extrabold">Editar Situação Prática</h3>
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Cenário e Pontos de Interação</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => {setEditingSituation(null); setIsEditingHotspots(false);}}>
                <X className="size-5" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8">
              <div className="grid gap-6">
                <div className="grid gap-2">
                  <Label>Título do Cenário</Label>
                  <Input 
                    value={editingSituation.title} 
                    onChange={e => setEditingSituation({...editingSituation, title: e.target.value})} 
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Descrição do Cenário</Label>
                  <RichTextEditor 
                    content={editingSituation.scenario} 
                    onChange={html => setEditingSituation({...editingSituation, scenario: html})} 
                    minHeight="150px"
                    placeholder="Descreva o cenário da situação prática..."
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Explicação/Feedback Pós-Cena</Label>
                  <RichTextEditor 
                    content={editingSituation.explanation || ""} 
                    onChange={html => setEditingSituation({...editingSituation, explanation: html})} 
                    minHeight="150px"
                    placeholder="Explique o que aconteceu e a conduta correta..."
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-bold">Hotspots Interativos ({editingSituation.elements?.length || 0})</Label>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => {
                      const newEl = { 
                        id: `el-${Date.now()}`, 
                        name: "Novo Ponto", 
                        info: "Descrição da ação...", 
                        x: 50, 
                        y: 50 
                      };
                      setEditingSituation({
                        ...editingSituation,
                        elements: [...(editingSituation.elements || []), newEl]
                      });
                    }}
                  >
                    <Plus className="size-4 mr-2" /> Novo Ponto
                  </Button>
                </div>

                <div className="relative aspect-[2/1] bg-muted rounded-2xl border-2 border-dashed border-border overflow-hidden cursor-crosshair group"
                  onClick={(e) => {
                    if (!isEditingHotspots) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width) * 100;
                    const y = ((e.clientY - rect.top) / rect.height) * 100;
                    
                    if (editingSituation.elements?.length > 0) {
                      const newElements = [...editingSituation.elements];
                      newElements[newElements.length - 1] = { ...newElements[newElements.length - 1], x, y };
                      setEditingSituation({ ...editingSituation, elements: newElements });
                    }
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5 flex items-center justify-center opacity-50">
                    <ImageIcon className="size-12 text-muted-foreground/20" />
                  </div>
                  
                  {editingSituation.elements?.map((el: any, idx: number) => (
                    <div 
                      key={el.id}
                      style={{ left: `${el.x}%`, top: `${el.y}%` }}
                      className="absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-primary-foreground font-bold text-xs shadow-lg"
                    >
                      {idx + 1}
                    </div>
                  ))}
                  
                  <div className="absolute bottom-4 right-4 px-3 py-1 bg-black/50 text-white text-[10px] rounded-full backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity">
                    {isEditingHotspots ? "Clique no mapa para posicionar" : "Clique em 'Editar Posição' no item abaixo"}
                  </div>
                </div>

                <div className="space-y-3">
                  {editingSituation.elements?.map((el: any, idx: number) => (
                    <div key={el.id} className="p-4 rounded-xl border border-border bg-accent/5 grid grid-cols-[auto_1fr_auto] gap-4 items-start">
                      <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-xs mt-1">
                        {idx + 1}
                      </div>
                      <div className="grid gap-3">
                        <Input 
                          placeholder="Nome do elemento (ex: Gaze)" 
                          value={el.name}
                          className="h-8 text-xs font-bold"
                          onChange={e => {
                            const newElements = [...editingSituation.elements];
                            newElements[idx].name = e.target.value;
                            setEditingSituation({...editingSituation, elements: newElements});
                          }}
                        />
                        <RichTextEditor 
                          content={el.info}
                          minHeight="100px"
                          placeholder="Informação detalhada da conduta"
                          onChange={html => {
                            const newElements = [...editingSituation.elements];
                            newElements[idx].info = html;
                            setEditingSituation({...editingSituation, elements: newElements});
                          }}
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <Button 
                          variant={isEditingHotspots ? "default" : "outline"} 
                          size="icon" 
                          className="size-8 rounded-full"
                          onClick={() => setIsEditingHotspots(!isEditingHotspots)}
                        >
                          <Pencil className="size-3" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="size-8 rounded-full text-destructive"
                          onClick={() => {
                            const newElements = editingSituation.elements.filter((_: any, i: number) => i !== idx);
                            setEditingSituation({...editingSituation, elements: newElements});
                          }}
                        >
                          <Trash2 className="size-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-border bg-accent/5 flex justify-end gap-3">
              <Button variant="ghost" className="rounded-full" onClick={() => {setEditingSituation(null); setIsEditingHotspots(false);}}>Cancelar</Button>
              <Button className="rounded-full px-8 bg-primary font-bold" onClick={handleSaveSituation}>
                <SaveIcon className="size-4 mr-2" /> Salvar Situação
              </Button>
            </div>
          </div>
        </div>
      )}


      {/* Illustration Modal */}
      {editingIllustration && (
        <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-lg rounded-3xl border border-border shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-border/50 flex items-center justify-between">
              <h3 className="font-extrabold text-lg">{editingIllustration.id ? "Editar Ilustração" : "Nova Ilustração"}</h3>
              <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setEditingIllustration(null)}>
                <X className="size-5" />
              </Button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="grid gap-2">
                <Label>Título</Label>
                <Input 
                  value={editingIllustration.title} 
                  onChange={e => setEditingIllustration({...editingIllustration, title: e.target.value})}
                  placeholder="Ex: Posição Lateral de Segurança"
                />
              </div>
              
              <div className="grid gap-2">
                <Label>Descrição (Opcional)</Label>
                <RichTextEditor 
                  content={editingIllustration.description || ""} 
                  onChange={html => setEditingIllustration({...editingIllustration, description: html})}
                  minHeight="120px"
                  placeholder="Uma breve explicação do que a imagem mostra..."
                />
              </div>

              <div className="grid gap-2">
                <Label>Imagem</Label>
                <div className="space-y-4">
                  {editingIllustration.image_url ? (
                    <div className="relative aspect-video rounded-2xl overflow-hidden border border-border/50 bg-accent/10">
                      <img src={editingIllustration.image_url} className="w-full h-full object-contain" />
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        className="absolute top-2 right-2 rounded-full h-8 px-3"
                        onClick={() => setEditingIllustration({...editingIllustration, image_url: ""})}
                      >
                        <Trash2 className="size-3 mr-2" /> Remover
                      </Button>
                    </div>
                  ) : (
                    <div className="relative">
                      <input 
                        type="file" 
                        id="ill-upload" 
                        className="hidden" 
                        accept="image/*"
                        onChange={handleFileUpload}
                        disabled={isUploading}
                      />
                      <label 
                        htmlFor="ill-upload"
                        className={cn(
                          "flex flex-col items-center justify-center aspect-video rounded-2xl border-2 border-dashed border-border/50 cursor-pointer hover:bg-accent/50 transition-colors gap-3",
                          isUploading && "opacity-50 cursor-not-allowed"
                        )}
                      >
                        {isUploading ? (
                          <>
                            <Loader2 className="size-8 animate-spin text-primary" />
                            <span className="text-xs font-bold uppercase">Enviando...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="size-8 text-muted-foreground" />
                            <div className="text-center">
                              <span className="text-xs font-bold uppercase block">Clique para fazer upload</span>
                              <span className="text-[10px] text-muted-foreground">PNG, JPG ou SVG (Máx 5MB)</span>
                            </div>
                          </>
                        )}
                      </label>
                    </div>
                  )}
                  <div className="grid gap-2">
                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Ou insira uma URL</Label>
                    <Input 
                      value={editingIllustration.image_url} 
                      onChange={e => setEditingIllustration({...editingIllustration, image_url: e.target.value})}
                      placeholder="https://..."
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-2">
                <Label>Ordem</Label>
                <Input 
                  type="number"
                  value={editingIllustration.order_index} 
                  onChange={e => setEditingIllustration({...editingIllustration, order_index: parseInt(e.target.value) || 0})}
                />
              </div>
            </div>

            <div className="p-6 border-t border-border bg-accent/5 flex justify-end gap-3">
              <Button variant="ghost" className="rounded-full" onClick={() => setEditingIllustration(null)}>Cancelar</Button>
              <Button 
                className="rounded-full px-8 bg-primary font-bold" 
                onClick={handleSaveIllustration}
                disabled={isUploading}
              >
                <SaveIcon className="size-4 mr-2" /> Salvar Ilustração
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Exit confirmation */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-[200] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-sm rounded-3xl border border-border shadow-2xl p-6 text-center space-y-6">
            <div className="size-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
              <AlertCircle className="size-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-extrabold">Alterações não salvas</h3>
              <p className="text-sm text-muted-foreground">Você deseja descartar as alterações feitas nesta aula?</p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 rounded-full" onClick={() => setShowExitConfirm(false)}>Continuar Editando</Button>
              <Button variant="destructive" className="flex-1 rounded-full" onClick={() => navigate({ to: `/admin/modules/${moduleId}/edit` as any })}>Descartar</Button>
            </div>
          </div>
        </div>
      )}

      {/* PDF Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-[200] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 md:p-8">
          <div className="bg-card w-full max-w-5xl h-[85vh] rounded-3xl border border-border shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-border/50 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-lg">Visualização do Material PDF</h3>
                <p className="text-xs text-muted-foreground font-semibold">Pré-visualização do conteúdo do aluno</p>
              </div>
              <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setPreviewOpen(false)}>
                <X className="size-5" />
              </Button>
            </div>
            
            <div className="flex-1 overflow-hidden p-6 bg-muted/10 flex flex-col">
              <PdfViewer 
                url={previewUrl}
                currentPage={1}
                onPageChange={() => {}}
                allowDownload={formData.pdf_download_allowed !== false}
                downloadFileName={formData.materials?.pdf_file_name || "material_aula.pdf"}
              />
            </div>
          </div>
        </div>
      )}


    </div>
  );
}

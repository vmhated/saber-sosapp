import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useModules, useLessons } from "@/hooks/use-platform";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { 
  ArrowLeft, Save, Eye, Video, FileText, Layout, 
  Settings, CheckCircle2, AlertCircle, Plus, Trash2, 
  Image as ImageIcon, ListChecks, HelpCircle, ExternalLink,
  ChevronRight, Pencil, Loader2, Play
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
  SelectValue 
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  fetchLessonSituations, 
  fetchLessonActivities, 
  fetchContentReferences, 
  qk 
} from "@/lib/queries";
import { updateLesson, getYoutubeMetadata } from "@/lib/cms.functions";
import { Markdown } from "@/components/Markdown";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/modules/$moduleId/lessons/$lessonId/edit")({
  component: AdminLessonEditPage,
});

function AdminLessonEditPage() {
  const { moduleId } = Route.useParams() as any;
  // A rota real para aula precisará de $lessonId
  const lessonId = (Route.useParams() as any).lessonId;
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: modules } = useModules(true);
  const { data: allLessons } = useLessons(moduleId, true);
  
  const module = modules?.find(m => m.id === moduleId);
  const lesson = allLessons?.find(l => l.id === lessonId);

  const updateLessonFn = useServerFn(updateLesson);
  const getYoutubeFn = useServerFn(getYoutubeMetadata);

  const [formData, setFormData] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("geral");
  const [isValidatingYoutube, setIsValidatingYoutube] = useState(false);
  const [youtubeMetadata, setYoutubeMetadata] = useState<any>(null);
  const [youtubeError, setYoutubeError] = useState<string | null>(null);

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
        order_index: lesson.order_index || 0,
      });
    }
  }, [lesson, formData]);

  // Debounce validation for YouTube URL
  useEffect(() => {
    if (!formData?.video_url) {
      setYoutubeMetadata(null);
      setYoutubeError(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsValidatingYoutube(true);
      setYoutubeError(null);
      try {
        const meta = await getYoutubeFn({ data: { url: formData.video_url } });
        setYoutubeMetadata(meta);
      } catch (err: any) {
        setYoutubeError(err.message || "Link inválido");
        setYoutubeMetadata(null);
      } finally {
        setIsValidatingYoutube(false);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [formData?.video_url]);

  const handleSave = async (isPublish = false) => {
    if (!formData) return;
    setIsSaving(true);
    try {
      const updates = { ...formData };
      if (isPublish) updates.status = "published";

      await updateLessonFn({
        data: {
          id: lessonId,
          updates,
          summary: isPublish ? "Publicação da aula" : "Atualização de rascunho"
        }
      });
      
      toast.success(isPublish ? "Aula publicada!" : "Rascunho salvo!");
      qc.invalidateQueries({ queryKey: qk.lessons(moduleId) });
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar");
    } finally {
      setIsSaving(false);
    }
  };

  if (!module || !lesson) {
    return (
      <div className="flex flex-col items-center justify-center p-20 gap-4">
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="text-muted-foreground font-bold">Carregando dados da aula...</p>
      </div>
    );
  }

  if (!formData) return null;

  return (
    <div className="space-y-8 pb-20">
      {/* Header Fixo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-background/95 backdrop-blur sticky top-0 z-40 py-4 border-b">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild className="rounded-full">
            <Link to={`/admin/modules/${moduleId}/edit` as any}>
              <ArrowLeft className="size-5" />
            </Link>
          </Button>
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              {formData.title || "Sem título"}
              <Badge status={formData.status} />
            </h2>
            <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
              Módulo: {module.title}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild className="rounded-full hidden sm:flex">
            <Link to={`/modulos/${module.slug}/aula/${lesson.slug}` as any}>
              <Eye className="mr-2 size-4" /> Visualizar
            </Link>
          </Button>
          <Button 
            variant="outline" 
            onClick={() => handleSave(false)} 
            disabled={isSaving || isValidatingYoutube}
            className="rounded-full font-bold border-primary/20 text-primary"
          >
            {isSaving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Save className="mr-2 size-4" />}
            Salvar Rascunho
          </Button>
          <Button 
            onClick={() => handleSave(true)} 
            disabled={isSaving || isValidatingYoutube}
            className="rounded-full font-bold bg-primary"
          >
            Publicar Aula
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-accent/50 p-1 rounded-xl w-full sm:w-auto overflow-x-auto justify-start">
          <TabsTrigger value="geral" className="rounded-lg font-bold gap-2">
            <Layout className="size-4" /> Geral
          </TabsTrigger>
          <TabsTrigger value="conteudo" className="rounded-lg font-bold gap-2">
            <FileText className="size-4" /> Conteúdo
          </TabsTrigger>
          <TabsTrigger value="media" className="rounded-lg font-bold gap-2">
            <Video className="size-4" /> Mídia & PDF
          </TabsTrigger>
          <TabsTrigger value="interativo" className="rounded-lg font-bold gap-2">
            <HelpCircle className="size-4" /> Interativo
          </TabsTrigger>
        </TabsList>

        <div className="grid gap-8 lg:grid-cols-[1fr_350px]">
          <div className="space-y-6">
            <TabsContent value="geral" className="space-y-6 m-0">
              <Card title="Informações Básicas">
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="title">Título da Aula</Label>
                    <Input 
                      id="title" 
                      value={formData.title} 
                      onChange={e => setFormData({...formData, title: e.target.value})} 
                      placeholder="Ex: Introdução à RCP"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="slug">Slug da URL</Label>
                    <Input 
                      id="slug" 
                      value={formData.slug} 
                      onChange={e => setFormData({...formData, slug: e.target.value})} 
                      placeholder="introducao-rcp"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="description">Descrição Curta</Label>
                    <Textarea 
                      id="description" 
                      value={formData.description} 
                      onChange={e => setFormData({...formData, description: e.target.value})} 
                      placeholder="Um breve resumo do que o aluno aprenderá nesta aula..."
                      rows={4}
                    />
                  </div>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="conteudo" className="space-y-6 m-0">
              <Card title="Editor de Texto (Markdown)">
                <div className="grid gap-4">
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Utilize o editor abaixo para o conteúdo teórico da aula. Suporta formatação **Markdown**.
                  </p>
                  <Textarea 
                    value={formData.content_md} 
                    onChange={e => setFormData({...formData, content_md: e.target.value})} 
                    placeholder="# Sua aula começa aqui..."
                    className="min-h-[400px] font-mono text-sm bg-accent/20 border-accent focus:border-primary/50"
                  />
                  <div className="mt-4 p-6 border rounded-2xl bg-card/30">
                    <Label className="mb-4 block text-xs uppercase tracking-widest opacity-50">Preview do Conteúdo</Label>
                    <Markdown source={formData.content_md || "_Nenhum conteúdo definido._"} />
                  </div>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="media" className="space-y-6 m-0">
              <Card title="Vídeo Principal (YouTube)">
                <div className="grid gap-6">
                  <div className="grid gap-2">
                    <div className="flex items-center justify-between">
                      <Label>URL do Vídeo (YouTube)</Label>
                      {isValidatingYoutube && (
                        <span className="text-[10px] text-primary animate-pulse font-bold flex items-center gap-1">
                          <Loader2 className="size-3 animate-spin" /> VALIDANDO...
                        </span>
                      )}
                      {!isValidatingYoutube && youtubeMetadata && (
                        <span className="text-[10px] text-success font-bold flex items-center gap-1">
                          <CheckCircle2 className="size-3" /> LINK VÁLIDO
                        </span>
                      )}
                      {!isValidatingYoutube && youtubeError && (
                        <span className="text-[10px] text-destructive font-bold flex items-center gap-1">
                          <AlertCircle className="size-3" /> {youtubeError.toUpperCase()}
                        </span>
                      )}
                    </div>
                    <Input 
                      value={formData.video_url} 
                      onChange={e => setFormData({...formData, video_url: e.target.value})} 
                      placeholder="https://www.youtube.com/watch?v=..."
                      className={cn(
                        "transition-all",
                        youtubeError ? "border-destructive ring-destructive/20" : 
                        youtubeMetadata ? "border-success ring-success/20" : ""
                      )}
                    />
                    <p className="text-[10px] text-muted-foreground italic">
                      Formatos aceitos: youtube.com/watch?v=..., youtu.be/..., youtube.com/shorts/...
                    </p>
                  </div>
                  
                  {formData.video_url && !youtubeError && (
                    <div className="space-y-4">
                      <div className="aspect-video rounded-2xl bg-black overflow-hidden border shadow-lg group relative ring-1 ring-border/50">
                        {youtubeMetadata?.videoId ? (
                          <iframe 
                            className="w-full h-full"
                            src={`https://www.youtube.com/embed/${youtubeMetadata.videoId}`} 
                            title="YouTube video player" 
                            frameBorder="0" 
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                            allowFullScreen
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-accent/10">
                            <Video className="size-12 text-muted-foreground/20" />
                            <p className="text-xs text-muted-foreground mt-4">Aguardando validação do vídeo...</p>
                          </div>
                        )}
                      </div>
                      
                      {youtubeMetadata && (
                        <div className="p-4 rounded-xl bg-primary/5 border border-primary/10 flex items-center gap-4">
                          <div className="size-12 rounded-lg overflow-hidden shrink-0 border border-primary/10">
                            <img src={youtubeMetadata.thumbnail} alt="Thumbnail" className="w-full h-full object-cover" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-primary uppercase tracking-widest">Vídeo Confirmado</p>
                            <h4 className="text-sm font-bold truncate max-w-[200px]">{youtubeMetadata.title}</h4>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {youtubeError && (
                    <div className="p-8 border-2 border-dashed border-destructive/20 rounded-2xl bg-destructive/5 text-center space-y-2">
                      <AlertCircle className="size-8 text-destructive mx-auto opacity-50" />
                      <p className="text-sm font-bold text-destructive">O link informado não parece ser um vídeo válido.</p>
                      <p className="text-xs text-muted-foreground">Verifique a URL e tente novamente.</p>
                    </div>
                  )}
                </div>
              </Card>

              <Card title="Material Complementar (PDF)">
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <Label>URL do PDF</Label>
                    <Input 
                      value={formData.pdf_url} 
                      onChange={e => setFormData({...formData, pdf_url: e.target.value})} 
                      placeholder="https://exemplo.com/material.pdf"
                    />
                  </div>
                  {formData.pdf_url && (
                    <div className="flex items-center gap-3 p-4 border rounded-xl bg-accent/20">
                      <FileText className="size-8 text-primary" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold truncate">{formData.pdf_url.split('/').pop()}</p>
                        <a href={formData.pdf_url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1">
                          Visualizar PDF <ExternalLink className="size-3" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="interativo" className="space-y-6 m-0">
              <div className="p-12 border-2 border-dashed rounded-3xl text-center space-y-4 bg-accent/5">
                <div className="size-16 rounded-full bg-accent flex items-center justify-center mx-auto text-muted-foreground">
                  <ListChecks className="size-8" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Gestão de Situações e Quizzes</h3>
                  <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                    A edição de situações práticas e quizzes será habilitada na próxima atualização do CMS. 
                    Por enquanto, utilize os dados do banco para estas estruturas.
                  </p>
                </div>
              </div>
            </TabsContent>
          </div>

          <aside className="space-y-6">
            <Card title="Configurações">
              <div className="space-y-6">
                <div className="grid gap-2">
                  <Label>Tipo de Aula</Label>
                  <Select 
                    value={formData.kind} 
                    onValueChange={val => setFormData({...formData, kind: val})}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="video">🎬 Vídeo Aula</SelectItem>
                      <SelectItem value="text">📝 Apenas Texto</SelectItem>
                      <SelectItem value="pdf">📄 Foco em PDF</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label>Ordem na Grade</Label>
                  <Input 
                    type="number"
                    value={formData.order_index} 
                    onChange={e => setFormData({...formData, order_index: parseInt(e.target.value) || 0})} 
                  />
                  <p className="text-[10px] text-muted-foreground font-bold uppercase">Define a posição sequencial da aula</p>
                </div>
              </div>
            </Card>

            <div className="soft-card p-6 border border-destructive/20 bg-destructive/5 text-destructive rounded-3xl">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <AlertCircle className="size-4" /> Zona Crítica
              </h4>
              <p className="text-xs mt-2 opacity-80 leading-relaxed">
                Remover uma aula é irreversível e afetará o progresso de todos os alunos que já a concluíram.
              </p>
              <Button variant="destructive" size="sm" className="w-full mt-4 rounded-full font-bold">
                <Trash2 className="mr-2 size-4" /> Excluir Aula
              </Button>
            </div>
          </aside>
        </div>
      </Tabs>
    </div>
  );
}

function Card({ children, title }: { children: React.ReactNode, title: string }) {
  return (
    <div className="soft-card border border-border p-8 bg-card/40 backdrop-blur-md space-y-6 rounded-3xl">
      <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground opacity-60 border-b pb-4">{title}</h3>
      {children}
    </div>
  );
}

function Badge({ status }: { status: string }) {
  const config: any = {
    published: { label: "Publicado", color: "bg-success/10 text-success border-success/20" },
    draft: { label: "Rascunho", color: "bg-warning/10 text-warning border-warning/20" },
  };
  const { label, color } = config[status] || config.draft;
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-tighter border ${color}`}>
      {label}
    </span>
  );
}

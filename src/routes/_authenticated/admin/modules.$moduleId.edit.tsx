import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useModules, useLessons } from "@/hooks/use-platform";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { 
  Save, Eye, ArrowLeft, Plus, Trash2, GripVertical, 
  Video, FileText, CheckCircle2, AlertCircle, Trash, Pencil, Archive 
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
import { updateModule, updateLesson, createLesson } from "@/lib/cms.functions";
import { qk } from "@/lib/queries";
import { useServerFn } from "@tanstack/react-start";
import { RichTextEditor } from "@/components/RichTextEditor";

export const Route = createFileRoute("/_authenticated/admin/modules/$moduleId/edit")({
  component: AdminModuleEditPage,
});

function AdminModuleEditPage() {
  const { moduleId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: modules } = useModules(true);
  const { data: lessons, refetch: refetchLessons } = useLessons(moduleId, true);
  
  const updateModuleFn = useServerFn(updateModule);
  const updateLessonFn = useServerFn(updateLesson);
  const createLessonFn = useServerFn(createLesson);
  
  const module = modules?.find(m => m.id === moduleId);
  
  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    summary: "",
    description: "",
    status: "draft" as any,
    level: "basic",
  });

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (module) {
      setFormData({
        title: module.title || "",
        slug: module.slug || "",
        summary: module.summary || "",
        description: module.description || "",
        status: module.status || "draft",
        level: module.level || "basic",
      });
    }
  }, [module]);

  async function handleSaveModule() {
    setIsSaving(true);
    try {
      await updateModuleFn({
        data: {
          id: moduleId,
          updates: formData,
          summary: "Atualização geral do módulo"
        }
      });
      toast.success("Módulo salvo com sucesso!");
      qc.invalidateQueries({ queryKey: qk.modules(true) });
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar módulo");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleLessonStatus(lessonId: string, currentStatus: string) {
    const newStatus = currentStatus === 'published' ? 'draft' : 'published';
    try {
      await updateLessonFn({
        data: {
          id: lessonId,
          updates: { status: newStatus },
          summary: `Alterou status da aula para ${newStatus}`
        }
      });
      toast.success(`Aula ${newStatus === 'published' ? 'publicada' : 'despublicada'}`);
      refetchLessons();
    } catch (err: any) {
      toast.error("Erro ao atualizar aula");
    }
  }

  async function handleAddLesson() {
    try {
      await createLessonFn({
        data: {
          module_id: moduleId,
          lesson: {
            title: "Nova Aula",
            slug: `nova-aula-${Date.now()}`,
            kind: "video",
            order_index: (lessons?.length || 0) + 1,
            status: "draft"
          }
        }
      });
      toast.success("Nova aula criada!");
      refetchLessons();
    } catch (err: any) {
      toast.error("Erro ao criar aula");
    }
  }

  if (!module) return <div className="p-10 text-center">Módulo não encontrado.</div>;

  return (
    <div className="space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <Link to="/admin/modules" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground font-bold">
          <ArrowLeft className="size-4" /> Voltar para lista
        </Link>
        <div className="flex gap-2">
          <Button variant="outline" asChild className="rounded-full">
            <Link to={`/modulos/${module.slug}` as any}>
              <Eye className="mr-2 size-4" /> Visualizar
            </Link>
          </Button>
          <Button onClick={handleSaveModule} disabled={isSaving} className="rounded-full bg-primary font-bold">
            <Save className="mr-2 size-4" /> {isSaving ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_0.4fr]">
        <div className="space-y-6">
          <Card sectionTitle="Dados do Módulo">
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="title">Título do Módulo</Label>
                <Input 
                  id="title" 
                  value={formData.title} 
                  onChange={e => setFormData({...formData, title: e.target.value})} 
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="slug">Slug (URL)</Label>
                <Input 
                  id="slug" 
                  value={formData.slug} 
                  onChange={e => setFormData({...formData, slug: e.target.value})} 
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="summary">Resumo Curto (Texto Simples)</Label>
                <Textarea 
                  id="summary" 
                  value={formData.summary} 
                  onChange={e => setFormData({...formData, summary: e.target.value})} 
                  placeholder="Aparece na lista de módulos..."
                />
              </div>
              <div className="grid gap-2">
                <Label>Descrição Detalhada (Editor Visual)</Label>
                <RichTextEditor 
                  content={formData.description} 
                  onChange={html => setFormData({...formData, description: html})}
                  placeholder="Introdução e detalhes do módulo..."
                  minHeight="200px"
                />
              </div>
            </div>
          </Card>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">Grade de Aulas</h3>
              <Button size="sm" onClick={handleAddLesson} variant="outline" className="rounded-full border-primary/20 text-primary">
                <Plus className="mr-1 size-4" /> Adicionar Aula
              </Button>
            </div>
            
            <div className="space-y-3">
              {lessons?.map((lesson, idx) => (
                <div key={lesson.id} className="soft-card border border-border p-4 flex items-center justify-between bg-card/40 group">
                  <div className="flex items-center gap-4">
                    <div className="cursor-grab opacity-30 group-hover:opacity-100">
                      <GripVertical className="size-4" />
                    </div>
                    <div className="size-8 rounded-lg bg-accent flex items-center justify-center text-primary">
                      {lesson.kind === 'video' ? <Video className="size-4" /> : <FileText className="size-4" />}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">{lesson.title}</h4>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                        Aula {idx + 1} • {lesson.status === 'published' ? '🟢 Publicada' : '🟡 Rascunho'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-xs font-bold rounded-full"
                      onClick={() => handleToggleLessonStatus(lesson.id, lesson.status)}
                    >
                      {lesson.status === 'published' ? 'Despublicar' : 'Publicar'}
                    </Button>
                    <Button asChild variant="ghost" size="icon" className="rounded-full">
                      <Link to={`/admin/modules/${moduleId}/lessons/${lesson.id}/edit` as any}>
                        <Pencil className="size-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <Card sectionTitle="Status e Nível">
            <div className="space-y-4">
              <div className="grid gap-2">
                <Label>Status de Publicação</Label>
                <Select 
                  value={formData.status} 
                  onValueChange={val => setFormData({...formData, status: val as any})}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">🟡 Rascunho</SelectItem>
                    <SelectItem value="published">🟢 Publicado</SelectItem>
                    <SelectItem value="approved">⚪ Arquivado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Nível de Dificuldade</Label>
                <Select 
                  value={formData.level} 
                  onValueChange={val => setFormData({...formData, level: val})}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basic">Básico</SelectItem>
                    <SelectItem value="intermediate">Intermediário</SelectItem>
                    <SelectItem value="advanced">Avançado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          <div className="soft-card p-6 border border-destructive/20 bg-destructive/5 text-destructive">
            <h4 className="font-bold text-sm flex items-center gap-2">
              <AlertCircle className="size-4" /> Zona de Risco
            </h4>
            <p className="text-xs mt-2 opacity-80 leading-relaxed">
              Excluir um módulo removerá todas as aulas e progresso associados. Use o arquivamento se quiser apenas ocultar o conteúdo.
            </p>
            <Button 
              variant="destructive" 
              size="sm" 
              className="w-full mt-4 rounded-full font-bold"
              onClick={async () => {
                if (!confirm("Tem certeza que deseja arquivar este módulo? Ele será ocultado dos alunos.")) return;
                try {
                  await updateModuleFn({
                    data: {
                      id: moduleId,
                      updates: { status: 'archived' },
                      summary: "Arquivou módulo via painel de edição"
                    }
                  });
                  toast.success("Módulo arquivado.");
                  qc.invalidateQueries({ queryKey: qk.modules(true) });
                  navigate({ to: '/admin/modules' });
                } catch (err) {
                  toast.error("Erro ao arquivar.");
                }
              }}
            >
              <Archive className="mr-2 size-4" /> Arquivar Módulo
            </Button>

          </div>
        </div>
      </div>
    </div>
  );
}

function Card({ children, sectionTitle }: { children: React.ReactNode, sectionTitle: string }) {
  return (
    <div className="soft-card border border-border p-6 bg-card/50 backdrop-blur-sm space-y-4">
      <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">{sectionTitle}</h3>
      {children}
    </div>
  );
}

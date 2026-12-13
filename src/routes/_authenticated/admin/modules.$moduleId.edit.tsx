import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useModules, useLessons } from "@/hooks/use-platform";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Save,
  Eye,
  ArrowLeft,
  Plus,
  GripVertical,
  Video,
  FileText,
  AlertCircle,
  Pencil,
  Archive,
  BookOpen,
  Layers,
  Loader2,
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
import { updateModule, updateLesson, createLesson } from "@/lib/cms.functions";
import { qk } from "@/lib/queries";
import { useServerFn } from "@tanstack/react-start";
import { RichTextEditor } from "@/components/RichTextEditor";
import { CmsBreadcrumb } from "@/components/admin/CmsBreadcrumb";
import { CmsSidebar } from "@/components/admin/CmsSidebar";

export const Route = createFileRoute("/_authenticated/admin/modules/$moduleId/edit")({
  head: () => ({
    meta: [
      { title: "Editar Módulo — S.O.S Saber Admin" },
      { name: "description", content: "Edição de dados, descrição e grade de aulas do módulo." },
    ],
  }),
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

  const module = modules?.find((m) => m.id === moduleId);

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
          summary: "Atualização geral do módulo",
        },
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
    const newStatus = currentStatus === "published" ? "draft" : "published";
    try {
      await updateLessonFn({
        data: {
          id: lessonId,
          updates: { status: newStatus },
          summary: `Alterou status da aula para ${newStatus}`,
        },
      });
      toast.success(`Aula ${newStatus === "published" ? "publicada" : "despublicada"}`);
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
            status: "draft",
          },
        },
      });
      toast.success("Nova aula criada!");
      refetchLessons();
    } catch (err: any) {
      toast.error("Erro ao criar aula");
    }
  }

  return (
    <div className="flex flex-1 h-full w-full overflow-hidden bg-background">
      {/* Left Tree Sidebar */}
      <CmsSidebar currentModuleId={moduleId} />

      {/* Main Content Workspace */}
      <div className="min-w-0 flex-1 overflow-y-auto p-4 pb-24 sm:p-8 sm:pb-24 lg:pb-8 space-y-8">
        {!module ? (
          <div className="p-12 text-center text-muted-foreground font-semibold flex items-center justify-center gap-2">
            <Loader2 className="size-5 animate-spin text-primary" />
            <span>Carregando módulo...</span>
          </div>
        ) : (
          <>
            {/* Top Header & Breadcrumbs */}
            <div className="space-y-4">
              <CmsBreadcrumb
                items={[
                  { label: "Módulos", href: "/admin/modules" },
                  { label: module.title, active: true },
                ]}
              />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-6">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <h1 className="min-w-0 break-words text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                      {module.title}
                    </h1>
                    <Badge
                      variant="outline"
                      className={
                        formData.status === "published"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-black"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px] font-black"
                      }
                    >
                      {formData.status === "published" ? "Publicado" : "Rascunho"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground font-medium">
                    {lessons?.length || 0} aulas cadastradas neste módulo
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button variant="outline" asChild className="rounded-full text-xs font-bold">
                    <Link to={`/modulos/${module.slug}` as any}>
                      <Eye className="mr-1.5 size-3.5" /> Visualizar como Aluno
                    </Link>
                  </Button>
                  <Button
                    onClick={handleSaveModule}
                    loading={isSaving}
                    loadingText="Salvando..."
                    className="rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-xs shadow-sm"
                  >
                    <Save className="mr-1.5 size-3.5" /> Salvar Alterações
                  </Button>
                </div>
              </div>
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
              {/* Left Column: Data & Lessons */}
              <div className="space-y-8">
                <div className="p-4 sm:p-6 rounded-3xl border border-border/80 bg-card space-y-6 shadow-xs">
                  <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                    <BookOpen className="size-4 text-primary" /> Informações do Módulo
                  </h3>

                  <div className="grid gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="title" className="text-xs font-extrabold">
                        Título do Módulo
                      </Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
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
                        onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                        className="rounded-xl text-xs h-9 font-mono"
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="summary" className="text-xs font-extrabold">
                        Resumo Curto
                      </Label>
                      <Textarea
                        id="summary"
                        value={formData.summary}
                        onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                        placeholder="Aparece no card do módulo na área do aluno..."
                        className="rounded-xl text-xs min-h-[80px]"
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label className="text-xs font-extrabold">
                        Descrição Detalhada (Editor Visual)
                      </Label>
                      <RichTextEditor
                        content={formData.description}
                        onChange={(html) => setFormData({ ...formData, description: html })}
                        placeholder="Introdução e objetivos pedagógicos do módulo..."
                        minHeight="200px"
                      />
                    </div>
                  </div>
                </div>

                {/* Lessons Section */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                      <Layers className="size-4 text-primary" /> Grade de Aulas do Módulo
                    </h3>
                    <Button
                      size="sm"
                      onClick={handleAddLesson}
                      variant="outline"
                      className="rounded-full text-xs font-bold border-primary/30 text-primary hover:bg-primary/10"
                    >
                      <Plus className="mr-1 size-3.5" /> Adicionar Aula
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {lessons?.map((lesson, idx) => (
                      <div
                        key={lesson.id}
                        className="p-4 rounded-3xl border border-border/80 bg-card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between hover:border-primary/40 hover:shadow-xs transition-all group"
                      >
                        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                          <div className="hidden cursor-grab sm:block opacity-30 group-hover:opacity-100 transition-opacity">
                            <GripVertical className="size-4 text-muted-foreground" />
                          </div>
                          <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                            {lesson.kind === "video" ? (
                              <Video className="size-4" />
                            ) : (
                              <FileText className="size-4 text-amber-500" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-extrabold text-sm text-foreground break-words sm:truncate">
                              {lesson.title}
                            </h4>
                            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                              Aula {idx + 1} •{" "}
                              {lesson.status === "published" ? "🟢 Publicada" : "🟡 Rascunho"}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs font-bold rounded-full sm:h-8"
                            onClick={() => handleToggleLessonStatus(lesson.id, lesson.status)}
                          >
                            {lesson.status === "published" ? "Despublicar" : "Publicar"}
                          </Button>
                          <Button
                            asChild
                            size="sm"
                            className="rounded-full bg-primary/10 hover:bg-primary text-primary hover:text-white font-bold text-xs sm:h-8 px-3.5 gap-1.5 shadow-none transition-all"
                          >
                            <Link
                              to={`/admin/modules/${moduleId}/lessons/${lesson.id}/edit` as any}
                            >
                              <Pencil className="size-3.5" /> Editar Aula
                            </Link>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Sidebar Column: Settings & Danger Zone */}
              <div className="space-y-6">
                <div className="p-6 rounded-3xl border border-border/80 bg-card space-y-4 shadow-xs">
                  <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                    Configurações
                  </h3>

                  <div className="space-y-4">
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
                          <SelectItem value="approved">⚪ Arquivado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid gap-2">
                      <Label className="text-xs font-extrabold">Nível de Dificuldade</Label>
                      <Select
                        value={formData.level}
                        onValueChange={(val) => setFormData({ ...formData, level: val })}
                      >
                        <SelectTrigger className="rounded-xl text-xs h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          <SelectItem value="basic">Básico</SelectItem>
                          <SelectItem value="intermediate">Intermediário</SelectItem>
                          <SelectItem value="advanced">Avançado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="p-6 rounded-3xl border border-destructive/20 bg-destructive/5 space-y-3">
                  <h4 className="font-extrabold text-sm text-destructive flex items-center gap-2">
                    <AlertCircle className="size-4" /> Zona de Risco
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Arquivar este módulo irá ocultá-lo dos alunos sem apagar o histórico de
                    progresso.
                  </p>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="w-full rounded-full font-bold text-xs h-9 mt-2"
                    onClick={async () => {
                      if (!confirm("Tem certeza que deseja arquivar este módulo?")) return;
                      try {
                        await updateModuleFn({
                          data: {
                            id: moduleId,
                            updates: { status: "archived" },
                            summary: "Arquivou módulo via painel",
                          },
                        });
                        toast.success("Módulo arquivado.");
                        qc.invalidateQueries({ queryKey: qk.modules(true) });
                        navigate({ to: "/admin/modules" });
                      } catch (err) {
                        toast.error("Erro ao arquivar.");
                      }
                    }}
                  >
                    <Archive className="mr-1.5 size-4" /> Arquivar Módulo
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

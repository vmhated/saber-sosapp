import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Megaphone,
  Send,
  Sparkles,
  Users,
  Eye,
  Check,
  Loader2,
  MapPin,
  ShieldCheck,
  Clock,
  Inbox,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NOTIFICATION_TEMPLATES, interpolateVariables } from "@/lib/notification-templates";
import { sendAdminNotificationFn } from "@/lib/admin-users.functions";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/notificacoes")({
  head: () => ({
    meta: [
      { title: "Central de Comunicação — S.O.S Saber Admin" },
      { name: "description", content: "Envio de notificações administrativas e comunicados aos alunos." },
    ],
  }),
  component: AdminNotificacoesPage,
});

function AdminNotificacoesPage() {
  const qc = useQueryClient();

  // Composer state
  const [targetType, setTargetType] = useState<"all" | "role" | "city">("all");
  const [targetRole, setTargetRole] = useState("student");
  const [targetCity, setTargetCity] = useState("Graça");
  const [selectedTemplateId, setSelectedTemplateId] = useState("general_announcement");
  const [title, setTitle] = useState("Comunicado Importante — S.O.S Saber");
  const [body, setBody] = useState("Olá, {{nome}}! Temos um novo comunicado importante sobre as atividades da plataforma S.O.S Saber.");
  const [category, setCategory] = useState("announcement");
  const [showPreview, setShowPreview] = useState(false);

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tmpl = NOTIFICATION_TEMPLATES.find((t) => t.id === templateId);
    if (tmpl) {
      setTitle(tmpl.defaultTitle);
      setBody(tmpl.defaultBody);
      setCategory(tmpl.category);
    }
  };

  const mutation = useMutation({
    mutationFn: async () => {
      return sendAdminNotificationFn({
        data: {
          targetType,
          targetRole: targetType === "role" ? targetRole : undefined,
          targetCity: targetType === "city" ? targetCity : undefined,
          title: title.trim(),
          body: body.trim(),
          category,
        },
      });
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["admin-audit-logs"] });
      toast.success(`Notificação transmitida com sucesso para ${res.count} usuário(s).`);
    },
    onError: (err: any) => {
      toast.error(err.message || "Falha ao enviar notificação.");
    },
  });

  const previewBody = interpolateVariables(body, {
    nome: "Victor Manoel",
    modulo: "Suporte Básico de Vida & RCP",
    cargo: "Aluno",
    motivo: "Revisão periódica",
    data: new Date().toLocaleDateString("pt-BR"),
  });

  const previewTitle = interpolateVariables(title, {
    nome: "Victor Manoel",
    modulo: "Suporte Básico de Vida & RCP",
    cargo: "Aluno",
    motivo: "Revisão periódica",
    data: new Date().toLocaleDateString("pt-BR"),
  });


  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
          <Megaphone className="size-6 text-primary" /> Central de Comunicação & Notificações
        </h2>
        <p className="text-xs text-muted-foreground">
          Dispare comunicados em massa, alertas de novos módulos ou avisos para públicos específicos.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        {/* Left: Compose Form */}
        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-sm space-y-6">
          <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
            <Send className="size-4 text-primary" /> Compor Transmissão
          </h3>

          {/* 1. Target Audience Selector */}
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Users className="size-3.5" /> Público de Destino
            </Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTargetType("all")}
                className={`p-3 rounded-2xl border text-xs font-bold transition-all ${
                  targetType === "all"
                    ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                    : "border-border hover:bg-muted/40 text-muted-foreground hover:text-foreground"
                }`}
              >
                Todos os Usuários
              </button>

              <button
                type="button"
                onClick={() => setTargetType("role")}
                className={`p-3 rounded-2xl border text-xs font-bold transition-all ${
                  targetType === "role"
                    ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                    : "border-border hover:bg-muted/40 text-muted-foreground hover:text-foreground"
                }`}
              >
                Por Cargo
              </button>

              <button
                type="button"
                onClick={() => setTargetType("city")}
                className={`p-3 rounded-2xl border text-xs font-bold transition-all ${
                  targetType === "city"
                    ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                    : "border-border hover:bg-muted/40 text-muted-foreground hover:text-foreground"
                }`}
              >
                Por Cidade
              </button>
            </div>

            {targetType === "role" && (
              <div className="pt-2">
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full h-10 px-3 py-2 text-xs font-semibold rounded-xl border border-border bg-background appearance-none"
                >
                  <option value="student">Apenas Alunos</option>
                  <option value="moderator">Apenas Moderadores</option>
                  <option value="editor">Apenas Admins</option>
                  <option value="super_admin">Apenas Super Admins</option>
                </select>
              </div>
            )}

            {targetType === "city" && (
              <div className="pt-2">
                <select
                  value={targetCity}
                  onChange={(e) => setTargetCity(e.target.value)}
                  className="w-full h-10 px-3 py-2 text-xs font-semibold rounded-xl border border-border bg-background appearance-none"
                >
                  <option value="Graça">Alunos de Graça</option>
                  <option value="Mucambo">Alunos de Mucambo</option>
                  <option value="Pacujá">Alunos de Pacujá</option>
                </select>
              </div>
            )}
          </div>

          {/* 2. Template Picker */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="size-3 text-primary" /> Biblioteca de Modelos
            </Label>
            <select
              value={selectedTemplateId}
              onChange={(e) => handleSelectTemplate(e.target.value)}
              className="w-full h-10 px-3 py-2 text-xs font-semibold rounded-xl border border-border bg-background appearance-none focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {NOTIFICATION_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Title */}
          <div className="space-y-1.5">
            <Label htmlFor="notif-title-page" className="text-xs font-bold text-muted-foreground">
              Título da Notificação
            </Label>
            <Input
              id="notif-title-page"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-xs font-bold rounded-xl"
            />
          </div>

          {/* 4. Body */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="notif-body-page" className="text-xs font-bold text-muted-foreground">
                Mensagem
              </Label>
              <button
                type="button"
                onClick={() => setShowPreview((p) => !p)}
                className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1"
              >
                <Eye className="size-3" /> {showPreview ? "Ocultar Preview" : "Ver Preview"}
              </button>
            </div>
            <Textarea
              id="notif-body-page"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              className="text-xs rounded-xl leading-relaxed resize-none"
            />
          </div>

          {/* Live Preview Box */}
          {showPreview && (
            <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-1.5 animate-in fade-in">
              <span className="text-[10px] font-mono font-bold uppercase text-muted-foreground">
                Exemplo de visualização no Notification Center do aluno:
              </span>
              <h5 className="text-xs font-black text-foreground">{previewTitle}</h5>
              <p className="text-xs text-muted-foreground leading-relaxed">{previewBody}</p>
            </div>
          )}

          {/* Submit */}
          <div className="pt-4 border-t border-border flex justify-end">
            <Button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending || !title.trim() || !body.trim()}
              className="rounded-full bg-[#E53935] hover:bg-[#E53935]/90 text-white font-bold text-xs px-6 py-5 shadow-lg shadow-[#E53935]/25 gap-2"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Disparando Transmissão...
                </>
              ) : (
                <>
                  <Send className="size-4" /> Disparar Notificação
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Right: Quick Guidelines & Templates Reference */}
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-card border border-border/80 shadow-sm space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-primary" /> Variáveis Disponíveis
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Você pode incluir os seguintes marcadores de texto em qualquer mensagem:
            </p>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-muted/40 font-mono text-[11px] flex justify-between">
                <span className="font-bold text-primary">{"{{nome}}"}</span>
                <span className="text-muted-foreground">Nome completo do aluno</span>
              </div>
              <div className="p-2.5 rounded-xl bg-muted/40 font-mono text-[11px] flex justify-between">
                <span className="font-bold text-primary">{"{{modulo}}"}</span>
                <span className="text-muted-foreground">Nome do módulo em foco</span>
              </div>
              <div className="p-2.5 rounded-xl bg-muted/40 font-mono text-[11px] flex justify-between">
                <span className="font-bold text-primary">{"{{cargo}}"}</span>
                <span className="text-muted-foreground">Cargo atualizado</span>
              </div>
              <div className="p-2.5 rounded-xl bg-muted/40 font-mono text-[11px] flex justify-between">
                <span className="font-bold text-primary">{"{{data}}"}</span>
                <span className="text-muted-foreground">Data atual formatada</span>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-muted/30 border border-border space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
              Entrega em Lotes Segura
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              O backend processa os envios em lotes de 200 registros simultâneos com inserção direta nas caixas de entrada dos alunos e registro automático no log de auditoria.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

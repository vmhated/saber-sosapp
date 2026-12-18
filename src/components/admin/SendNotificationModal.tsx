import React, { useState } from "react";
import { Send, Megaphone, Check, Loader2, Sparkles, Eye, Users, User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NOTIFICATION_TEMPLATES, interpolateVariables } from "@/lib/notification-templates";
import { sendAdminNotificationFn } from "@/lib/admin-users.functions";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface SendNotificationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetType?: "individual" | "all" | "role" | "city" | "filtered";
  targetUserId?: string;
  targetUserName?: string;
  targetRole?: string;
  targetCity?: string;
  targetStatus?: string;
  recipientCount?: number;
  onSuccess?: () => void;
}

export function SendNotificationModal({
  open,
  onOpenChange,
  targetType = "all",
  targetUserId,
  targetUserName,
  targetRole = "all",
  targetCity = "all",
  targetStatus = "all",
  recipientCount,
  onSuccess,
}: SendNotificationModalProps) {
  const qc = useQueryClient();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("general_announcement");
  const [title, setTitle] = useState("Comunicado Importante — S.O.S Saber");
  const [body, setBody] = useState(
    "Olá, {{nome}}! Temos um novo comunicado importante sobre as atividades da plataforma S.O.S Saber.",
  );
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
          targetUserId,
          targetRole: targetRole !== "all" ? targetRole : undefined,
          targetCity: targetCity !== "all" ? targetCity : undefined,
          targetStatus: targetStatus !== "all" ? targetStatus : undefined,
          title: title.trim(),
          body: body.trim(),
          category,
        },
      });
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["admin-audit-logs"] });
      toast.success(`Notificação enviada com sucesso para ${res.count} usuário(s).`);
      onOpenChange(false);
      if (onSuccess) onSuccess();
    },
    onError: (err: any) => {
      toast.error(err.message || "Falha ao enviar notificação.");
    },
  });

  const previewBody = interpolateVariables(body, {
    nome: targetUserName || "Victor Manoel",
    modulo: "Suporte Básico de Vida",
    cargo: "Aluno",
    motivo: "Revisão periódica",
    data: new Date().toLocaleDateString("pt-BR"),
  });

  const previewTitle = interpolateVariables(title, {
    nome: targetUserName || "Victor Manoel",
    modulo: "Suporte Básico de Vida",
    cargo: "Aluno",
    motivo: "Revisão periódica",
    data: new Date().toLocaleDateString("pt-BR"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto p-6 rounded-3xl bg-card border-border shadow-2xl space-y-4">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <Megaphone className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                Enviar Notificação Administrativa
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground flex items-center gap-1.5 pt-0.5">
                {targetType === "individual" ? (
                  <>
                    <User className="size-3 text-primary" /> Destinatário:{" "}
                    <strong>{targetUserName || "Aluno"}</strong>
                  </>
                ) : (
                  <>
                    <Users className="size-3 text-primary" /> Público selecionado:{" "}
                    <strong>
                      {recipientCount ? `${recipientCount} usuários` : "Todos os alunos filtrados"}
                    </strong>
                  </>
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Template Picker */}
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="size-3 text-primary" /> Modelo Pré-definido
          </Label>
          <select
            value={selectedTemplateId}
            onChange={(e) => handleSelectTemplate(e.target.value)}
            className="w-full h-10 px-3 py-2 text-xs font-semibold rounded-xl border border-border bg-background cms-select appearance-none focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {NOTIFICATION_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* Title Input */}
        <div className="space-y-1.5">
          <Label htmlFor="notif-title" className="text-xs font-bold text-muted-foreground">
            Título da Notificação
          </Label>
          <Input
            id="notif-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título do aviso..."
            className="text-xs rounded-xl font-bold"
          />
        </div>

        {/* Body Textarea */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="notif-body" className="text-xs font-bold text-muted-foreground">
              Mensagem (Suporta variáveis: {"{{nome}}"}, {"{{modulo}}"}, {"{{data}}"})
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
            id="notif-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            className="text-xs rounded-xl leading-relaxed resize-none"
          />
        </div>

        {/* Live Preview Box */}
        {showPreview && (
          <div className="p-3.5 rounded-2xl bg-muted/40 border border-border space-y-1 animate-in fade-in">
            <span className="text-[10px] font-mono font-bold uppercase text-muted-foreground">
              Visualização para o aluno:
            </span>
            <h5 className="text-xs font-black text-foreground">{previewTitle}</h5>
            <p className="text-xs text-muted-foreground leading-relaxed">{previewBody}</p>
          </div>
        )}

        <DialogFooter className="flex flex-row flex-wrap justify-end gap-2 pt-2 border-t border-border">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={mutation.isPending}
            className="rounded-full text-xs font-semibold px-4"
          >
            Cancelar
          </Button>
          <Button
            size="sm"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !title.trim() || !body.trim()}
            className="rounded-full text-xs font-bold bg-primary hover:bg-primary/90 text-white px-5 gap-1.5 shadow-md shadow-primary/20"
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="size-3.5 animate-spin" /> Enviando...
              </>
            ) : (
              <>
                <Send className="size-3.5" /> Enviar Notificação
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

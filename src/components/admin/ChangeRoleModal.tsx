import { useEffect, useState } from "react";
import { Check, Loader2, UserCheck, AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PlatformRole } from "@/lib/platform";
import { updateUserRoleFn } from "@/lib/admin-users.functions";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface ChangeRoleModalProps {
  userId: string;
  userName: string;
  currentRole: PlatformRole;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const ROLES_INFO: Array<{
  role: PlatformRole;
  label: string;
  description: string;
  badgeClass: string;
}> = [
  {
    role: "student",
    label: "Aluno",
    description: "Acesso regular aos módulos, aulas, simulados e emissão de certificados.",
    badgeClass: "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300",
  },
  {
    role: "tester",
    label: "Testador",
    description:
      "Conta de teste: define o próprio XP, nível, conquistas e certificados de demonstração. Nada disso tem validade.",
    badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20",
  },
  {
    role: "moderator",
    label: "Moderador",
    description: "Pode moderar comentários, dúvidas e revisar materiais de estudo.",
    badgeClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20",
  },
  {
    role: "editor",
    label: "Admin",
    description: "Criação, edição e gerenciamento dos módulos e aulas do CMS.",
    badgeClass: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20",
  },
  {
    role: "super_admin",
    label: "Super Admin",
    description:
      "Controle total da plataforma: gerenciamento de usuários, cargos, auditoria e envio de notificações em massa.",
    badgeClass: "bg-primary/15 text-primary border border-primary/30",
  },
];

export function ChangeRoleModal({
  userId,
  userName,
  currentRole,
  open,
  onOpenChange,
  onSuccess,
}: ChangeRoleModalProps) {
  const qc = useQueryClient();
  const [selectedRole, setSelectedRole] = useState<PlatformRole>(currentRole);
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) {
      setSelectedRole(currentRole);
      setReason("");
    }
  }, [open, currentRole, userId]);

  const mutation = useMutation({
    mutationFn: async () => {
      return updateUserRoleFn({
        data: {
          targetUserId: userId,
          newRole: selectedRole,
          reason: reason.trim() || undefined,
        },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-user-details", userId] });
      qc.invalidateQueries({ queryKey: ["admin-users-list"] });
      qc.invalidateQueries({ queryKey: ["admin-user-metrics"] });
      qc.invalidateQueries({ queryKey: ["admin-audit-logs"] });
      toast.success(`Cargo de ${userName} alterado com sucesso.`);
      onOpenChange(false);
      if (onSuccess) onSuccess();
    },
    onError: (err: any) => {
      toast.error(err.message || "Falha ao alterar cargo do usuário.");
    },
  });

  const isPromotingToSuperAdmin = selectedRole === "super_admin" && currentRole !== "super_admin";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto p-6 rounded-3xl bg-card border-border shadow-2xl space-y-4">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <UserCheck className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">Alterar Cargo do Usuário</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Gerencie as permissões e nível de acesso de <strong>{userName}</strong>.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Roles Radio List */}
        <div className="space-y-2.5 pt-2">
          <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Selecione o Novo Cargo
          </Label>

          <div className="grid gap-2">
            {ROLES_INFO.map((info) => {
              const isSelected = selectedRole === info.role;
              return (
                <div
                  key={info.role}
                  onClick={() => setSelectedRole(info.role)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                    isSelected
                      ? "border-primary bg-primary/5 ring-1 ring-primary shadow-sm"
                      : "border-border/70 hover:border-border hover:bg-muted/30"
                  }`}
                >
                  <div
                    className={`size-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/40"
                    }`}
                  >
                    {isSelected && <div className="size-1.5 rounded-full bg-white" />}
                  </div>

                  <div className="flex-1 space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-foreground">{info.label}</span>
                      <span
                        className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${info.badgeClass}`}
                      >
                        {info.role === currentRole ? "Atual" : info.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {info.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Super Admin Warning */}
        {isPromotingToSuperAdmin && (
          <div className="p-3.5 rounded-2xl bg-primary/10 border border-primary/30 flex items-start gap-3 text-primary">
            <AlertTriangle className="size-5 shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <strong className="font-extrabold block">Atenção: Ação Crítica</strong>
              <p className="text-stone-300 leading-relaxed">
                Promover este usuário para Super Admin concede acesso total e irrestrito às
                configurações, usuários e permissões da plataforma.
              </p>
            </div>
          </div>
        )}

        {/* Optional Motive Input */}
        <div className="space-y-1.5">
          <Label htmlFor="reason" className="text-xs font-bold text-muted-foreground">
            Motivo da Alteração (Opcional — Registrado no Audit Log)
          </Label>
          <Textarea
            id="reason"
            placeholder="Ex: Promovido para gerenciar novos conteúdos educacionais..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            className="text-xs rounded-xl resize-none"
          />
        </div>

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
            disabled={mutation.isPending || selectedRole === currentRole}
            className="rounded-full text-xs font-bold bg-primary hover:bg-primary/90 text-white px-5 gap-1.5"
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="size-3.5 animate-spin" /> Atualizando...
              </>
            ) : (
              <>
                <Check className="size-3.5" /> Confirmar Cargo
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

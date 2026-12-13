import { useEffect, useState } from "react";
import { ShieldCheck, AlertTriangle, Loader2, Check, UserX, Clock } from "lucide-react";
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
import { setUserStatusFn } from "@/lib/admin-users.functions";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface SuspendBanModalProps {
  userId: string;
  userName: string;
  mode: "suspend" | "ban" | "reactivate";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function SuspendBanModal({
  userId,
  userName,
  mode,
  open,
  onOpenChange,
  onSuccess,
}: SuspendBanModalProps) {
  const qc = useQueryClient();
  const [durationHours, setDurationHours] = useState<number>(168); // 7 days by default
  const [reason, setReason] = useState("");
  const [confirmationInput, setConfirmationInput] = useState("");

  useEffect(() => {
    if (open) {
      setDurationHours(168);
      setReason("");
      setConfirmationInput("");
    }
  }, [open, userId, mode]);

  const isBanning = mode === "ban";
  const isReactivating = mode === "reactivate";

  const mutation = useMutation({
    mutationFn: async () => {
      const finalStatus = isReactivating ? "active" : isBanning ? "banned" : "suspended";

      return setUserStatusFn({
        data: {
          targetUserId: userId,
          status: finalStatus,
          durationHours: mode === "suspend" ? durationHours : undefined,
          reason: reason.trim() || undefined,
        },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-user-details", userId] });
      qc.invalidateQueries({ queryKey: ["admin-users-list"] });
      qc.invalidateQueries({ queryKey: ["admin-audit-logs"] });
      qc.invalidateQueries({ queryKey: ["admin-user-metrics"] });

      const msg = isReactivating
        ? `Usuário ${userName} reativado com sucesso.`
        : isBanning
          ? `Usuário ${userName} banido permanentemente.`
          : `Usuário ${userName} suspenso temporariamente.`;

      toast.success(msg);
      onOpenChange(false);
      if (onSuccess) onSuccess();
    },
    onError: (err: any) => {
      toast.error(err.message || "Falha ao alterar status da conta.");
    },
  });

  const canConfirmBan = !isBanning || confirmationInput.trim().toUpperCase() === "BANIR";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto p-6 rounded-3xl bg-card border-border shadow-2xl space-y-4">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div
              className={`size-10 rounded-2xl flex items-center justify-center shrink-0 ${
                isReactivating
                  ? "bg-success/15 text-success"
                  : isBanning
                    ? "bg-[#E53935]/20 text-[#E53935]"
                    : "bg-amber-500/15 text-amber-600"
              }`}
            >
              {isReactivating ? <ShieldCheck className="size-5" /> : <UserX className="size-5" />}
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {isReactivating
                  ? "Reativar Conta de Usuário"
                  : isBanning
                    ? "Banir Usuário Permanentemente"
                    : "Suspender Conta de Usuário"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Aluno alvo: <strong>{userName}</strong>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Warning Callout */}
        <div
          className={`p-3.5 rounded-2xl border flex items-start gap-3 text-xs leading-relaxed ${
            isReactivating
              ? "bg-success/10 border-success/30 text-success"
              : isBanning
                ? "bg-[#E53935]/10 border-[#E53935]/30 text-[#E53935]"
                : "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400"
          }`}
        >
          <AlertTriangle className="size-4.5 shrink-0 mt-0.5" />
          <div>
            {isReactivating ? (
              <p>
                O usuário terá o acesso desbloqueado imediatamente e poderá voltar a acessar a
                plataforma.
              </p>
            ) : isBanning ? (
              <p>
                <strong>Ação Irreversível de Segurança:</strong> Todas as sessões ativas do usuário
                serão revogadas e ele será permanentemente impedido de realizar login.
              </p>
            ) : (
              <p>
                As sessões ativas serão encerradas imediatamente. O usuário não conseguirá acessar a
                plataforma até a expiração da suspensão.
              </p>
            )}
          </div>
        </div>

        {/* Suspension Duration Options */}
        {mode === "suspend" && (
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="size-3.5" /> Duração da Suspensão
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "1 Hora", hours: 1 },
                { label: "24 Horas (1 dia)", hours: 24 },
                { label: "7 Dias", hours: 168 },
                { label: "30 Dias", hours: 720 },
              ].map((d) => (
                <button
                  key={d.hours}
                  type="button"
                  onClick={() => setDurationHours(d.hours)}
                  className={`p-2.5 rounded-xl border text-xs font-bold transition-all ${
                    durationHours === d.hours
                      ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                      : "border-border hover:bg-muted/40 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Motive / Reason */}
        {!isReactivating && (
          <div className="space-y-1.5">
            <Label htmlFor="ban-reason" className="text-xs font-bold text-muted-foreground">
              Motivo (Opcional — Exibido ao usuário e registrado no Audit Log)
            </Label>
            <Textarea
              id="ban-reason"
              placeholder="Ex: Violação das diretrizes de conduta ou termos de uso..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              className="text-xs rounded-xl resize-none"
            />
          </div>
        )}

        {/* Explicit Confirmation for Permanent Ban */}
        {isBanning && (
          <div className="space-y-2 p-3 rounded-2xl bg-muted/40 border border-border">
            <Label htmlFor="ban-confirm" className="text-xs font-bold text-foreground block">
              Para confirmar, digite{" "}
              <span className="font-mono text-[#E53935] font-black">BANIR</span> abaixo:
            </Label>
            <Input
              id="ban-confirm"
              placeholder="BANIR"
              value={confirmationInput}
              onChange={(e) => setConfirmationInput(e.target.value)}
              className="text-xs font-mono font-bold tracking-widest uppercase rounded-xl"
            />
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
            disabled={mutation.isPending || !canConfirmBan}
            className={`rounded-full text-xs font-bold px-5 gap-1.5 text-white ${
              isReactivating
                ? "bg-success hover:bg-success/90"
                : "bg-[#E53935] hover:bg-[#E53935]/90"
            }`}
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="size-3.5 animate-spin" /> Processando...
              </>
            ) : (
              <>
                <Check className="size-3.5" />
                {isReactivating
                  ? "Confirmar Reativação"
                  : isBanning
                    ? "Confirmar Banimento"
                    : "Confirmar Suspensão"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

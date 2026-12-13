import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Mail,
  UserPlus,
  UserCheck,
  Clock,
  ShieldAlert,
  MoreVertical,
  Trash2,
  Send,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useInvites, useRole } from "@/hooks/use-platform";
import { createInvite, deleteRow, qk } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PlatformRole } from "@/lib/platform";

export const Route = createFileRoute("/_authenticated/admin/invites")({
  head: () => ({
    meta: [{ title: "Gestão de Convites — S.O.S Saber Admin" }],
  }),
  component: AdminInvitesPage,
});

function AdminInvitesPage() {
  const { user } = useAuth();
  const { isSuperAdmin } = useRole();
  const { data: invites, isLoading, refetch } = useInvites();
  const qc = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newInvite, setNewInvite] = useState({
    email: "",
    fullName: "",
    role: "editor" as PlatformRole,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isSuperAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <ShieldAlert className="mb-4 size-12 text-destructive" />
        <h1 className="text-2xl font-bold">Acesso Restrito</h1>
        <p className="text-muted-foreground">Você não tem permissão para acessar esta área.</p>
      </div>
    );
  }

  async function handleCreateInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    setIsSubmitting(true);
    try {
      await createInvite(newInvite.email, newInvite.fullName, newInvite.role, user.id);
      toast.success("Convite enviado com sucesso!");
      setIsDialogOpen(false);
      setNewInvite({ email: "", fullName: "", role: "editor" });
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Erro ao criar convite.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteInvite(id: string) {
    try {
      await deleteRow("admin_invites", id);
      toast.success("Convite removido.");
      refetch();
    } catch (err: any) {
      toast.error("Erro ao remover convite.");
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case "accepted":
        return (
          <Badge className="bg-green-500/10 text-green-600 hover:bg-green-500/10">Aceito</Badge>
        );
      case "expired":
        return (
          <Badge variant="outline" className="text-muted-foreground">
            Expirado
          </Badge>
        );
      default:
        return (
          <Badge className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/10">Pendente</Badge>
        );
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Gestão de Convites"
        description="Convide novos administradores, editores e moderadores para a plataforma."
        actions={
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-full bg-primary font-bold">
                <UserPlus className="mr-2 size-4" /> Novo Convite
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Convidar Novo Admin</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateInvite} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome Completo</Label>
                  <Input
                    id="name"
                    value={newInvite.fullName}
                    onChange={(e) => setNewInvite({ ...newInvite, fullName: e.target.value })}
                    placeholder="Ex: João Silva"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newInvite.email}
                    onChange={(e) => setNewInvite({ ...newInvite, email: e.target.value })}
                    placeholder="joao@exemplo.com"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Papel</Label>
                  <Select
                    value={newInvite.role}
                    onValueChange={(val) =>
                      setNewInvite({ ...newInvite, role: val as PlatformRole })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um papel" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="editor">Editor</SelectItem>
                      <SelectItem value="moderator">Moderador</SelectItem>
                      <SelectItem value="super_admin">Super Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-[10px] text-muted-foreground">
                    Super Admin: Controle total | Moderador: Gestão de conteúdo e usuários | Editor:
                    Apenas conteúdo.
                  </p>
                </div>
                <DialogFooter>
                  <Button
                    type="submit"
                    loading={isSubmitting}
                    loadingText="Enviando..."
                    className="w-full rounded-full"
                  >
                    Enviar Convite
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="rounded-3xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-cards w-full text-left">
            <thead className="border-b border-border bg-muted/50">
              <tr className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Convidado</th>
                <th className="px-6 py-4">Papel</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-muted-foreground">
                    Carregando convites...
                  </td>
                </tr>
              ) : invites && invites.length > 0 ? (
                invites.map((invite) => (
                  <tr key={invite.id} className="group hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="size-10 shrink-0 rounded-full bg-accent flex items-center justify-center text-primary">
                          <Mail className="size-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm">{invite.full_name}</p>
                          <p className="break-all text-xs text-muted-foreground">{invite.email}</p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Papel" className="px-6 py-4">
                      <Badge variant="secondary" className="font-medium">
                        {invite.role}
                      </Badge>
                    </td>
                    <td data-label="Status" className="px-6 py-4">
                      {getStatusBadge(invite.status)}
                    </td>
                    <td data-label="Ações" className="px-6 py-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-full"
                            aria-label={`Ações do convite de ${invite.full_name}`}
                          >
                            <MoreVertical className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onSelect={() => {
                              const link = `${window.location.origin}/auth?mode=signup&invite=${invite.token}`;
                              navigator.clipboard.writeText(link);
                              toast.success("Link copiado para a área de transferência!");
                            }}
                          >
                            <Send className="mr-2 size-4" /> Copiar Link
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => handleDeleteInvite(invite.id)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="mr-2 size-4" /> Remover
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-20 text-center text-muted-foreground">
                    Nenhum convite encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="soft-card p-6 border border-border/50 bg-accent/10">
        <div className="flex items-start gap-4">
          <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <ShieldAlert className="size-5" />
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-sm">Segurança e Processo</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              O sistema de convites garante que apenas pessoas autorizadas recebam privilégios
              administrativos. Cada link é único e vinculado ao e-mail informado.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from "react";
import {
  Bell,
  CheckCheck,
  BookOpen,
  Award,
  ShieldAlert,
  AlertTriangle,
  Wrench,
  Megaphone,
  Inbox,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getUserInboxNotificationsFn,
  markNotificationAsReadFn,
  markAllNotificationsAsReadFn,
  UserInboxNotification,
} from "@/lib/admin-users.functions";
import { formatDate } from "@/lib/platform";
import { toast } from "sonner";

export function NotificationCenter() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: notifications = [], isLoading } = useQuery<UserInboxNotification[]>({
    queryKey: ["user-inbox-notifications"],
    queryFn: () => getUserInboxNotificationsFn(),
    refetchInterval: 30_000,
  });

  const markReadMutation = useMutation({
    mutationFn: (notificationId: string) => markNotificationAsReadFn({ data: { notificationId } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["user-inbox-notifications"] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => markAllNotificationsAsReadFn(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["user-inbox-notifications"] });
      toast.success("Todas as notificações foram marcadas como lidas.");
    },
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "module":
        return <BookOpen className="size-4 text-primary" />;
      case "certificate":
        return <Award className="size-4 text-amber-500" />;
      case "security":
        return <ShieldAlert className="size-4 text-primary" />;
      case "warning":
        return <AlertTriangle className="size-4 text-amber-500" />;
      case "maintenance":
        return <Wrench className="size-4 text-stone-400" />;
      default:
        return <Megaphone className="size-4 text-blue-500" />;
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Abrir notificações"
          className="relative size-11 shrink-0 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <Bell className="size-5" />
          {unreadCount > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-xs font-bold leading-none text-white ring-2 ring-background">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[min(24rem,calc(100vw-1rem))] p-0 rounded-2xl bg-card border border-border shadow-2xl overflow-hidden backdrop-blur-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/80 bg-muted/20">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-extrabold text-foreground">Notificações</h4>
            {unreadCount > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                {unreadCount} novas
              </span>
            )}
          </div>

          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markAllMutation.mutate()}
              disabled={markAllMutation.isPending}
              className="-mr-2 px-3 text-muted-foreground"
            >
              <CheckCheck className="size-3.5" /> Marcar lidas
            </Button>
          )}
        </div>

        {/* Notifications List */}
        <div className="max-h-[min(380px,calc(var(--radix-popover-content-available-height)-5rem))] overflow-y-auto divide-y divide-border/40 scrollbar-thin">
          {isLoading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Carregando notificações...
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-12 px-6 flex flex-col items-center justify-center text-center space-y-2">
              <div className="size-12 rounded-2xl bg-muted/40 flex items-center justify-center text-muted-foreground">
                <Inbox className="size-6" />
              </div>
              <p className="text-sm font-bold text-foreground">Nenhuma notificação</p>
              <p className="text-xs text-muted-foreground">
                Você receberá avisos sobre novos módulos, certificados e comunicados aqui.
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => !n.read && markReadMutation.mutate(n.id)}
                className={`p-4 transition-colors cursor-pointer flex items-start gap-3.5 ${
                  n.read
                    ? "bg-card/40 opacity-75 hover:bg-muted/20"
                    : "bg-primary/5 hover:bg-primary/10"
                }`}
              >
                <div className="size-8 rounded-xl bg-background border border-border/80 flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  {getCategoryIcon(n.category)}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h5
                      className={`truncate text-sm leading-tight ${!n.read ? "font-bold text-foreground" : "font-semibold text-muted-foreground"}`}
                    >
                      {n.title}
                    </h5>
                    {!n.read && <span className="size-2 rounded-full bg-primary shrink-0" />}
                  </div>
                  <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
                    {n.body}
                  </p>
                  <span className="block pt-0.5 text-xs text-muted-foreground">
                    {formatDate(n.created_at)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

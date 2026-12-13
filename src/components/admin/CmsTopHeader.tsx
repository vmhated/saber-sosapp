import { Link, useLocation } from "@tanstack/react-router";
import { BookOpen, ArrowLeft, Users, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useRole } from "@/hooks/use-platform";

export function CmsTopHeader() {
  const location = useLocation();
  const { isSuperAdmin } = useRole();

  const navItems = [
    { label: "Visão Geral", href: "/admin/content" },
    { label: "Módulos", href: "/admin/modules" },
  ];

  return (
    <header className="z-30 flex shrink-0 select-none flex-wrap items-center justify-between gap-x-3 border-b border-border bg-card/95 px-2 pt-[env(safe-area-inset-top)] backdrop-blur-md sm:px-6 md:h-[calc(3.5rem+env(safe-area-inset-top))] md:flex-nowrap">
      {/* Left Brand & Exit Button */}
      <div className="flex h-14 min-w-0 items-center gap-1 sm:gap-3">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="rounded-full text-xs font-bold gap-1.5 text-muted-foreground hover:text-foreground h-11 px-3 lg:h-8"
        >
          <Link to="/dashboard" aria-label="Sair do CMS">
            <ArrowLeft className="size-3.5" /> <span className="hidden sm:inline">Sair do CMS</span>
          </Link>
        </Button>

        <div className="hidden h-4 w-px shrink-0 bg-border sm:block" />

        <div className="flex min-w-0 items-center gap-2 font-black text-sm text-foreground tracking-tight">
          <div className="size-7 shrink-0 rounded-xl bg-[#E53935] text-white flex items-center justify-center shadow-xs">
            <BookOpen className="size-4" />
          </div>
          <span className="truncate">CMS Educacional</span>
          <Badge
            variant="outline"
            className="hidden whitespace-nowrap text-[9px] lg:inline-flex font-black uppercase px-2 py-0.5 rounded-full border-primary/30 text-primary bg-primary/10"
          >
            PRO CMS
          </Badge>
        </div>
      </div>

      {/* Center Nav Tabs */}
      <nav
        aria-label="Seções do CMS"
        className="order-last mb-2 flex w-full items-center gap-1 rounded-full border border-border/50 bg-muted/40 p-1 md:order-none md:mb-0 md:w-auto"
      >
        {navItems.map((item) => {
          const isActive =
            location.pathname === item.href ||
            (item.href === "/admin/modules" && location.pathname.startsWith("/admin/modules"));
          return (
            <Button
              key={item.href}
              asChild
              variant={isActive ? "secondary" : "ghost"}
              size="sm"
              className={`rounded-full px-4 text-xs font-bold transition-all h-9 flex-1 md:h-7 md:flex-none ${
                isActive
                  ? "bg-background text-foreground shadow-xs font-extrabold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Link to={item.href as any}>{item.label}</Link>
            </Button>
          );
        })}
      </nav>

      {/* Right Admin Shortcut Actions */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        {isSuperAdmin && (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-full text-xs font-bold size-11 p-0 gap-1.5 border-border shadow-none lg:h-8 lg:w-auto lg:px-3"
          >
            <Link to="/admin/usuarios">
              <Users className="size-3.5 text-primary" />
              <span className="sr-only lg:not-sr-only">Usuários</span>
            </Link>
          </Button>
        )}

        <Button
          asChild
          variant="ghost"
          size="sm"
          className="rounded-full text-xs font-bold size-11 p-0 gap-1.5 text-muted-foreground lg:h-8 lg:w-auto lg:px-3"
        >
          <Link to="/admin/auditoria">
            <ShieldCheck className="size-3.5" />
            <span className="sr-only lg:not-sr-only">Log Auditoria</span>
          </Link>
        </Button>
      </div>
    </header>
  );
}

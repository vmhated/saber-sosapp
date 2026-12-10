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
    <header className="h-14 border-b border-border bg-card/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between shrink-0 select-none z-30">
      {/* Left Brand & Exit Button */}
      <div className="flex items-center gap-3">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="rounded-full text-xs font-bold gap-1.5 text-muted-foreground hover:text-foreground h-8 px-3"
        >
          <Link to="/dashboard">
            <ArrowLeft className="size-3.5" /> Sair do CMS
          </Link>
        </Button>

        <div className="h-4 w-px bg-border shrink-0" />

        <div className="flex items-center gap-2 font-black text-sm text-foreground tracking-tight">
          <div className="size-7 rounded-xl bg-[#E53935] text-white flex items-center justify-center shadow-xs">
            <BookOpen className="size-4" />
          </div>
          <span>CMS Educacional</span>
          <Badge
            variant="outline"
            className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full border-primary/30 text-primary bg-primary/10"
          >
            PRO CMS
          </Badge>
        </div>
      </div>

      {/* Center Nav Tabs */}
      <nav className="hidden md:flex items-center gap-1 p-1 bg-muted/40 rounded-full border border-border/50">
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
              className={`rounded-full px-4 text-xs font-bold transition-all h-7 ${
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
      <div className="flex items-center gap-2">
        {isSuperAdmin && (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-full text-xs font-bold h-8 px-3 gap-1.5 border-border shadow-none"
          >
            <Link to="/admin/usuarios">
              <Users className="size-3.5 text-primary" /> Usuários
            </Link>
          </Button>
        )}

        <Button
          asChild
          variant="ghost"
          size="sm"
          className="rounded-full text-xs font-bold h-8 px-3 gap-1.5 text-muted-foreground"
        >
          <Link to="/admin/auditoria">
            <ShieldCheck className="size-3.5" /> Log Auditoria
          </Link>
        </Button>
      </div>
    </header>
  );
}

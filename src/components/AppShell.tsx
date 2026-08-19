import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  AlertCircle, Award, BookOpen, Home, LifeBuoy, LogOut, Menu, Moon, Search, Sun, TrendingUp, User as UserIcon, X, UserPlus,
} from "lucide-react";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useProfile, useRole } from "@/hooks/use-platform";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";

type NavItem = {
  to: string;
  label: string;
  icon: React.ElementType;
  auth: boolean;
  priority?: boolean;
};

const NAV: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: Home, auth: true },
  { to: "/modulos", label: "Módulos", icon: BookOpen, auth: false },
  { to: "/consulta", label: "Consultar Unidades", icon: LifeBuoy, auth: false },
  { to: "/progresso", label: "Meu Progresso", icon: TrendingUp, auth: true },
  { to: "/certificados", label: "Certificados", icon: Award, auth: true },
  { to: "/perfil", label: "Meu Perfil", icon: UserIcon, auth: true },
];

const MOBILE_NAV = [
  { to: "/dashboard", label: "Início", icon: Home },
  { to: "/modulos", label: "Módulos", icon: BookOpen },
  { to: "/consulta", label: "Unidades", icon: LifeBuoy },
  { to: "/busca", label: "Buscar", icon: Search },
  { to: "/progresso", label: "Progresso", icon: TrendingUp },
] as const;

const MotionLink = motion(Link);

export function Logo({ compact = false }: { compact?: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = pathname === "/";

  return (
    <Link to="/" className="group flex items-center gap-2.5 sm:gap-4 outline-none focus-visible:ring-2 focus-visible:ring-primary/20 rounded-xl px-0.5 sm:px-1">
      <motion.div
        className="relative flex size-10 sm:size-14 md:size-16 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl overflow-hidden"
        initial={false}
        animate={isActive ? { scale: 1.02, y: -1 } : { scale: 1, y: 0 }}
        whileHover={{ scale: 1.08, y: -3, boxShadow: "0 12px 28px -8px hsl(var(--primary) / 0.25)" }}
        whileTap={{ scale: 0.94, y: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 18 }}
      >
        <motion.img
          src="/logo.png"
          alt="S.O.S SABER"
          className="h-full w-full object-contain p-0.5 sm:p-1"
          whileHover={{ rotate: 8, scale: 1.05 }}
          whileTap={{ rotate: -4, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 260, damping: 16 }}
        />
        {isActive && (
          <motion.span
            className="pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl ring-2 ring-primary/30 ring-offset-2 ring-offset-background"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            aria-hidden
          />
        )}
      </motion.div>
      {!compact && (
        <motion.div
          className="flex flex-col"
          initial={false}
          animate={isActive ? { x: 2 } : { x: 0 }}
          whileHover={{ x: 4 }}
          transition={{ type: "spring", stiffness: 300, damping: 22 }}
        >
          <span className="text-base sm:text-xl font-black leading-[0.9] tracking-[-0.04em] text-foreground transition-colors group-hover:text-primary">
            S.O.S <span className="text-primary italic group-hover:text-foreground transition-colors">SABER</span>
          </span>
          <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.25em] sm:tracking-[0.3em] text-muted-foreground/60 leading-tight mt-1 sm:mt-1.5 transition-colors group-hover:text-primary/60">
            EDUCAÇÃO DE ELITE
          </span>
        </motion.div>
      )}
    </Link>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user } = useAuth();
  const { isStaff } = useRole();

  const items = NAV.filter((item) => !item.auth || !!user);

  return (
    <nav className="flex flex-col gap-1" aria-label="Navegação principal">
      {items.map((item) => {
        const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
        return (
          <MotionLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
              active
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
            whileHover={{ scale: 1.02, x: 3 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
          >
            <item.icon className={cn("size-[18px] shrink-0", active ? "text-primary" : "text-muted-foreground")} />
            <span className="truncate">{item.label}</span>
            {active && <span className="ml-auto h-5 w-1 rounded-full bg-primary" aria-hidden />}
          </MotionLink>
        );
      })}
      {isStaff && (
        <div className="mt-4 px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Gestão & CMS
        </div>
      )}
      {isStaff && (
        <>
          <MotionLink
            to={"/admin/content" as any}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
              (pathname === "/admin/content" || pathname.startsWith("/admin/content"))
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
            whileHover={{ scale: 1.02, x: 3 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
          >
            <BookOpen className={cn("size-[18px] shrink-0", pathname.startsWith("/admin/content") ? "text-primary" : "text-muted-foreground")} />
            <span className="truncate">CMS Educacional</span>
          </MotionLink>

          <MotionLink
            to={"/admin/modules" as any}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
              (pathname === "/admin/modules" || pathname.startsWith("/admin/modules"))
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
            whileHover={{ scale: 1.02, x: 3 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
          >
            <BookOpen className={cn("size-[18px] shrink-0", pathname.startsWith("/admin/modules") ? "text-primary" : "text-muted-foreground")} />
            <span className="truncate">Gerenciar Módulos</span>
          </MotionLink>

          <MotionLink
            to={"/admin/usuarios" as any}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
              (pathname === "/admin/usuarios" || pathname.startsWith("/admin/usuarios"))
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
            whileHover={{ scale: 1.02, x: 3 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
          >
            <UserIcon className={cn("size-[18px] shrink-0", pathname.startsWith("/admin/usuarios") ? "text-primary" : "text-muted-foreground")} />
            <span className="truncate">Painel de Usuários</span>
          </MotionLink>

          <MotionLink
            to={"/admin/invites" as any}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
              (pathname === "/admin/invites" || pathname.startsWith("/admin/invites"))
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
            whileHover={{ scale: 1.02, x: 3 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
          >
            <UserPlus className={cn("size-[18px] shrink-0", pathname.startsWith("/admin/invites") ? "text-primary" : "text-muted-foreground")} />
            <span className="truncate">Convites Admin</span>
          </MotionLink>
        </>
      )}

    </nav>
  );
}

function UserMenu() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { roles, isStaff } = useRole();
  const navigate = useNavigate();
  const qc = useQueryClient();

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
          <Link to="/auth">Entrar</Link>
        </Button>
        <Button asChild size="sm" className="rounded-full">
          <Link to="/auth" search={{ mode: "signup" }}>Criar conta</Link>
        </Button>
      </div>
    );
  }

  const name = profile?.full_name ?? user.email ?? "Você";
  const initials = name.slice(0, 2).toUpperCase();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-full p-1 pr-2 transition-colors hover:bg-muted" aria-label="Menu do usuário">
          <Avatar className="size-8">
            <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
            <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">{initials}</AvatarFallback>
          </Avatar>
          <span className="hidden max-w-[120px] truncate text-sm font-medium md:block">{name}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="px-2 py-1.5">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-primary">{roles.join(" · ")}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link to="/perfil">Meu perfil</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/certificados">Certificados</Link></DropdownMenuItem>
        {isStaff && (
          <DropdownMenuItem asChild>
            <Link to="/admin/usuarios" className="font-bold text-primary">
              Painel Administrativo
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()} className="text-destructive">
          <LogOut className="mr-2 size-4" /> Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}>
      {theme === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </Button>
  );
}

function SearchBar() {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  return (
    <form
      className="relative hidden flex-1 md:block"
      onSubmit={(e) => { e.preventDefault(); navigate({ to: "/busca", search: { q: value } }); }}
      role="search"
    >
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="O que você quer aprender ou consultar?"
        aria-label="Busca global"
        className="h-10 w-full max-w-xl rounded-full border border-border bg-surface pl-10 pr-4 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/40 focus:bg-card focus:ring-2 focus:ring-ring/25"
      />
    </form>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user } = useAuth();

  useEffect(() => { setOpen(false); }, [pathname]);

  const mobileItems = MOBILE_NAV.filter((i) => (i.to === "/dashboard" || i.to === "/progresso" ? !!user : true));

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r border-sidebar-border bg-sidebar pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] lg:flex">
        <div className="px-4 py-5">
          <Logo />
        </div>
        <div className="mt-2 flex-1 overflow-y-auto px-4">
          <NavList />
        </div>
        
        <div className="mt-auto px-4 pb-8 pt-4 border-t border-sidebar-border/50 bg-sidebar/50 backdrop-blur-sm">
          <MotionLink
            to="/consulta"
            className="flex items-center justify-center gap-3 w-full rounded-2xl bg-[#E53935] px-5 py-4 text-sm font-black text-white shadow-soft outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar transition-colors hover:bg-[#D32F2F] group"
            whileHover={{ scale: 1.03, y: -2, boxShadow: "0 12px 28px -8px rgba(229, 57, 53, 0.35)" }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
          >
            <AlertCircle className="size-5 shrink-0 group-hover:animate-pulse" />
            <span className="tracking-tighter uppercase">Central S.O.S</span>
          </MotionLink>
          <p className="mt-3 text-[10px] text-center font-bold uppercase tracking-widest text-muted-foreground/60 leading-tight">
            Acesso Rápido de Emergência
          </p>
        </div>
      </aside>

      <div className="lg:pl-[252px]">
        <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-2xl pt-[env(safe-area-inset-top)] transition-all duration-300">
          <div className="mx-auto flex h-16 sm:h-20 lg:h-24 max-w-7xl items-center gap-2 sm:gap-4 px-3 sm:px-8">
            <Button variant="ghost" size="icon" className="lg:hidden shrink-0 size-9" onClick={() => setOpen(true)} aria-label="Abrir menu">
              <Menu className="size-5 sm:size-6" />
            </Button>
            <div className="lg:hidden shrink-0"><Logo compact /></div>
            
            <div className="flex-1 flex justify-center max-w-2xl mx-auto">
              <SearchBar />
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3">
              <Button asChild variant="ghost" size="icon" className="md:hidden size-9" aria-label="Buscar">
                <Link to="/busca" search={{ q: "" }}><Search className="size-4.5" /></Link>
              </Button>
              {user && <NotificationCenter />}
              <div className="hidden sm:flex items-center bg-muted/50 rounded-full p-1 border border-border/50">
                <ThemeToggle />
              </div>
              <div className="h-8 w-px bg-border/20 hidden sm:block" />
              <UserMenu />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-3.5 pb-28 pt-5 sm:px-6 sm:pt-6 lg:pb-16">{children}</main>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="flex w-[280px] flex-col bg-sidebar p-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="flex items-center justify-between px-4 py-5">
            <Logo />
            <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Fechar menu"><X className="size-5" /></Button>
          </div>
          <div className="flex flex-1 flex-col overflow-y-auto px-4">
            <NavList onNavigate={() => setOpen(false)} />
          </div>
          
          <div className="mt-auto px-4 pb-8 pt-4 border-t border-sidebar-border/50 bg-sidebar/50 backdrop-blur-sm">
            <MotionLink
              to="/consulta"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-3 w-full rounded-2xl bg-[#E53935] px-5 py-4 text-sm font-black text-white shadow-soft outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar transition-colors hover:bg-[#D32F2F] group"
              whileHover={{ scale: 1.03, y: -2, boxShadow: "0 12px 28px -8px rgba(229, 57, 53, 0.35)" }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
            >
              <AlertCircle className="size-5 shrink-0 group-hover:animate-pulse" />
              <span className="tracking-tighter uppercase">Central S.O.S</span>
            </MotionLink>
            <p className="mt-3 text-[10px] text-center font-bold uppercase tracking-widest text-muted-foreground/60 leading-tight">
              Acesso Rápido de Emergência
            </p>
          </div>
        </SheetContent>
      </Sheet>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur lg:hidden pb-[env(safe-area-inset-bottom)]"
        aria-label="Navegação rápida"
      >
        <div className="grid h-full" style={{ gridTemplateColumns: `repeat(${mobileItems.length}, minmax(0, 1fr))` }}>
          {mobileItems.map((item) => {
            const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
            return (
              <motion.div
                key={item.to}
                className="relative flex min-h-[50px] flex-col items-center justify-center"
                whileHover={{ scale: 1.08, y: -2 }}
                whileTap={{ scale: 0.92 }}
                animate={active ? { scale: 1.05 } : { scale: 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 22 }}
              >
                <Link
                  to={item.to}
                  search={item.to === "/busca" ? { q: "" } : undefined}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 text-[9px] xs:text-[10px] sm:text-[11px] font-bold transition-colors px-0.5 text-center leading-tight outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-inset rounded-none w-full h-full",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <item.icon className="size-4.5 sm:size-[19px]" />
                  <span className="truncate w-full px-1">{item.label}</span>
                </Link>
                {active && (
                  <motion.span
                    layoutId="mobileActiveIndicator"
                    className="pointer-events-none absolute -top-px left-1/2 h-1 w-8 -translate-x-1/2 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    aria-hidden
                  />
                )}
              </motion.div>
            );
          })}
        </div>

      </nav>
    </div>
  );
}

export function PageHeader({
  title, description, actions, eyebrow,
}: { title: string; description?: string; actions?: React.ReactNode; eyebrow?: React.ReactNode }) {
  return (
    <div className="mb-6 sm:mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 flex-1">
        {eyebrow && <div className="mb-1.5 sm:mb-2">{eyebrow}</div>}
        <h1 className="text-[var(--text-fluid-3xl)] font-black tracking-tight text-foreground break-words leading-[1.1]">{title}</h1>
        {description && <p className="mt-1.5 sm:mt-2 max-w-2xl text-[var(--text-fluid-base)] text-muted-foreground leading-relaxed break-words">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2 sm:gap-3 self-start sm:self-auto pt-1 sm:pt-0">{actions}</div>}
    </div>
  );
}

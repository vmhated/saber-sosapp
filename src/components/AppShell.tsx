import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  AlertCircle, Award, BookOpen, ChevronRight, Download, FileText, Home, Layers, LogOut, Megaphone, Menu, Moon, Search, ShieldCheck, Sun, TrendingUp, User as UserIcon, UserPlus, Users, WifiOff, X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useProfile, useRole } from "@/hooks/use-platform";
import { useTheme } from "@/hooks/use-theme";
import { usePwa } from "@/components/pwa/PwaManager";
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
  { to: "/progresso", label: "Meu Progresso", icon: TrendingUp, auth: true },
  { to: "/certificados", label: "Certificados", icon: Award, auth: true },
  { to: "/perfil", label: "Meu Perfil", icon: UserIcon, auth: true },
];

const MOBILE_NAV = [
  { to: "/dashboard", label: "Início", icon: Home },
  { to: "/modulos", label: "Módulos", icon: BookOpen },
  { to: "/busca", label: "Buscar", icon: Search },
  { to: "/progresso", label: "Progresso", icon: TrendingUp },
] as const;

const MotionLink = motion.create(Link);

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
  const { isInstallable, installPwa } = usePwa();

  const mainItems = NAV.filter((item) => !item.auth || !!user);

  return (
    <nav className="flex flex-col gap-6 py-2" aria-label="Navegação principal">
      {/* Aluno Section */}
      <div className="space-y-1">
        <div className="px-3 pb-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">
          Navegação Principal
        </div>
        {mainItems.map((item) => {
          const active = pathname === item.to || (item.to !== "/" && pathname.startsWith(`${item.to}/`));
          const Icon = item.icon;
          return (
            <MotionLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative group flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                active
                  ? "bg-primary/10 text-foreground font-bold border border-primary/20 shadow-sm shadow-primary/5"
                  : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
              )}
              whileHover={{ scale: 1.01, x: 3 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
            >
              {active && (
                <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary shadow-[0_0_10px_hsl(var(--primary))]" aria-hidden />
              )}
              <div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                  active
                    ? "bg-primary/15 text-primary"
                    : "bg-muted/40 text-muted-foreground group-hover:bg-muted group-hover:text-foreground"
                )}
              >
                <Icon className="size-4" />
              </div>
              <span className="truncate">{item.label}</span>
            </MotionLink>
          );
        })}
      </div>

      {/* PWA Install Button */}
      {isInstallable && (
        <div className="px-1">
          <button
            onClick={() => {
              installPwa();
              if (onNavigate) onNavigate();
            }}
            className="w-full flex items-center gap-2.5 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 text-xs font-bold text-primary hover:bg-primary/20 transition-all shadow-sm"
          >
            <Download className="size-4 shrink-0 animate-bounce" />
            <span className="truncate">Instalar App S.O.S</span>
          </button>
        </div>
      )}

      {/* Staff Section */}
      {isStaff && (
        <div className="space-y-1 pt-3 border-t border-border/40">
          <div className="px-3 pb-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-primary/80 flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-primary animate-pulse" />
            Administração
          </div>

          <MotionLink
            to={"/admin" as any}
            onClick={onNavigate}
            className={cn(
              "relative group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
              pathname.startsWith("/admin")
                ? "bg-primary/10 text-foreground font-bold border border-primary/20 shadow-sm shadow-primary/5"
                : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
            )}
            whileHover={{ scale: 1.01, x: 3 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
          >
            {pathname.startsWith("/admin") && (
              <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary shadow-[0_0_10px_hsl(var(--primary))]" aria-hidden />
            )}
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                  pathname.startsWith("/admin")
                    ? "bg-primary/15 text-primary"
                    : "bg-muted/40 text-muted-foreground group-hover:bg-muted group-hover:text-foreground"
                )}
              >
                <ShieldCheck className="size-4" />
              </div>
              <div className="flex flex-col text-left min-w-0">
                <span className="truncate block font-bold leading-tight text-foreground">Gestão & CMS</span>
                <span className="text-[9px] font-medium text-muted-foreground block truncate">Hub de Serviços</span>
              </div>
            </div>

            <ChevronRight className={cn("size-3.5 text-muted-foreground shrink-0 group-hover:translate-x-0.5 transition-transform", pathname.startsWith("/admin") && "text-primary")} />
          </MotionLink>
        </div>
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
  const { isOffline } = usePwa();

  useEffect(() => { setOpen(false); }, [pathname]);

  const mobileItems = MOBILE_NAV.filter((i) => (i.to === "/dashboard" || i.to === "/progresso" ? !!user : true));

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] flex-col border-r border-border/60 bg-sidebar/95 backdrop-blur-xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] lg:flex">
        <div className="px-5 py-5 border-b border-border/40">
          <Logo />
        </div>
        <div className="mt-2 flex-1 overflow-y-auto px-3.5 scrollbar-none">
          <NavList />
        </div>
        
        <div className="mt-auto px-4 pb-6 pt-4 border-t border-border/40 bg-sidebar/50 backdrop-blur-sm">
          <MotionLink
            to="/consulta"
            className="relative overflow-hidden flex items-center justify-between gap-3 w-full rounded-2xl bg-gradient-to-r from-[#E53935] via-[#E53935] to-[#D32F2F] p-3.5 text-xs font-black text-white shadow-lg shadow-[#E53935]/25 outline-none focus-visible:ring-2 focus-visible:ring-primary/50 group"
            whileHover={{ scale: 1.02, y: -2, boxShadow: "0 14px 30px -6px rgba(229, 57, 53, 0.45)" }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
          >
            <div className="flex items-center gap-2.5">
              <div className="relative flex size-8 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur-md">
                <AlertCircle className="size-4 group-hover:scale-110 transition-transform" />
                <span className="absolute -top-0.5 -right-0.5 flex size-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                  <span className="relative inline-flex rounded-full size-2 bg-white"></span>
                </span>
              </div>
              <div className="flex flex-col text-left">
                <span className="text-xs font-black uppercase tracking-tight leading-tight text-white">Central S.O.S</span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-white/80 leading-tight">Unidades 24h</span>
              </div>
            </div>
            <ChevronRight className="size-4 text-white/70 group-hover:translate-x-0.5 transition-transform" />
          </MotionLink>
        </div>
      </aside>

      <div className="lg:pl-[256px]">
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
              {isOffline && (
                <div className="flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 text-[11px] font-bold text-amber-500 animate-pulse">
                  <WifiOff className="size-3.5" />
                  <span className="hidden sm:inline">Modo Offline</span>
                </div>
              )}
              <Button asChild variant="ghost" size="icon" className="md:hidden size-9">
                <Link to="/busca" search={{ q: "" }} aria-label="Buscar"><Search className="size-4.5" /></Link>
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
        <SheetContent side="left" className="flex w-[280px] flex-col bg-sidebar/95 backdrop-blur-xl p-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="flex items-center justify-between px-5 py-5 border-b border-border/40">
            <Logo />
            <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Fechar menu"><X className="size-5" /></Button>
          </div>
          <div className="flex flex-1 flex-col overflow-y-auto px-3.5 scrollbar-none">
            <NavList onNavigate={() => setOpen(false)} />
          </div>
          
          <div className="mt-auto px-4 pb-6 pt-4 border-t border-border/40 bg-sidebar/50 backdrop-blur-sm">
            <MotionLink
              to="/consulta"
              onClick={() => setOpen(false)}
              className="relative overflow-hidden flex items-center justify-between gap-3 w-full rounded-2xl bg-gradient-to-r from-[#E53935] via-[#E53935] to-[#D32F2F] p-3.5 text-xs font-black text-white shadow-lg shadow-[#E53935]/25 outline-none focus-visible:ring-2 focus-visible:ring-primary/50 group"
              whileHover={{ scale: 1.02, y: -2, boxShadow: "0 14px 30px -6px rgba(229, 57, 53, 0.45)" }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
            >
              <div className="flex items-center gap-2.5">
                <div className="relative flex size-8 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur-md">
                  <AlertCircle className="size-4 group-hover:scale-110 transition-transform" />
                  <span className="absolute -top-0.5 -right-0.5 flex size-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                    <span className="relative inline-flex rounded-full size-2 bg-white"></span>
                  </span>
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-xs font-black uppercase tracking-tight leading-tight text-white">Central S.O.S</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-white/80 leading-tight">Unidades 24h</span>
                </div>
              </div>
              <ChevronRight className="size-4 text-white/70 group-hover:translate-x-0.5 transition-transform" />
            </MotionLink>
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

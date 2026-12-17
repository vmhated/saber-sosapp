import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Award,
  BookOpen,
  ChevronRight,
  Download,
  Home,
  LogOut,
  Menu,
  Moon,
  Phone,
  Search,
  ShieldCheck,
  Sun,
  TrendingUp,
  User as UserIcon,
  WifiOff,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useProfile, useRole } from "@/hooks/use-platform";
import { useTheme } from "@/hooks/use-theme";
import { usePwa } from "@/components/pwa/PwaManager";
import { cn, initialsOf } from "@/lib/utils";
import { LogoMark } from "@/components/LogoMark";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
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

// Emergency sits in the middle: it is the one item a phone user may need in a hurry.
const MOBILE_NAV = [
  { to: "/dashboard", label: "Início", icon: Home },
  { to: "/modulos", label: "Módulos", icon: BookOpen },
  { to: "/consulta", label: "S.O.S", icon: Phone },
  { to: "/busca", label: "Buscar", icon: Search },
  { to: "/progresso", label: "Progresso", icon: TrendingUp },
] as const;

function SosCentralButton({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      to="/consulta"
      onClick={onClick}
      className="group flex w-full items-center gap-3 rounded-2xl bg-primary p-3 text-white outline-none transition-[background-color,scale] hover:bg-primary/90 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/15">
        <Phone className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 text-left leading-tight">
        <span className="block text-sm font-bold">Central S.O.S</span>
        <span className="block text-xs text-white/90">Telefones e unidades 24h</span>
      </span>
      <ChevronRight
        className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="S.O.S Saber, página inicial"
      className="flex min-h-11 items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <LogoMark className="h-8 w-10 shrink-0 text-primary sm:h-9 sm:w-11" />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="whitespace-nowrap text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
            S.O.S <span className="text-primary">Saber</span>
          </span>
          <span className="mt-1 hidden whitespace-nowrap text-xs text-muted-foreground sm:block">
            Primeiros socorros na prática
          </span>
        </span>
      )}
    </Link>
  );
}

const NAV_LINK =
  "group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40";

function navLinkClass(active: boolean) {
  return cn(
    NAV_LINK,
    active
      ? "bg-primary/10 text-foreground"
      : "text-muted-foreground hover:bg-muted hover:text-foreground",
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user } = useAuth();
  const { isStaff } = useRole();
  const { isInstallable, installPwa } = usePwa();

  const mainItems = NAV.filter((item) => !item.auth || !!user);
  const adminActive = pathname.startsWith("/admin");

  return (
    <nav className="flex flex-col gap-5 py-3" aria-label="Navegação principal">
      <div className="space-y-1">
        {mainItems.map((item) => {
          const active =
            pathname === item.to || (item.to !== "/" && pathname.startsWith(`${item.to}/`));
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={navLinkClass(active)}
            >
              <Icon className={cn("size-[18px] shrink-0", active && "text-primary")} aria-hidden />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>

      {isInstallable && (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            installPwa();
            onNavigate?.();
          }}
        >
          <Download /> Instalar aplicativo
        </Button>
      )}

      {isStaff && (
        <div className="border-t border-border/60 pt-4">
          <Link
            to={"/admin" as any}
            onClick={onNavigate}
            aria-current={adminActive ? "page" : undefined}
            className={navLinkClass(adminActive)}
          >
            <ShieldCheck
              className={cn("size-[18px] shrink-0", adminActive && "text-primary")}
              aria-hidden
            />
            <span className="min-w-0 flex-1 truncate">Administração</span>
            <ChevronRight className="size-4 shrink-0" aria-hidden />
          </Link>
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
        <Button asChild size="sm">
          <Link to="/auth" search={{ mode: "signup" }}>
            Criar conta
          </Link>
        </Button>
      </div>
    );
  }

  const name = profile?.full_name ?? user.email ?? "Você";
  const initials = initialsOf(name);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex min-h-11 items-center gap-2 rounded-full p-1 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/40 md:pr-3"
          aria-label="Menu do usuário"
        >
          <Avatar className="size-8">
            <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
            <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-[120px] truncate text-sm font-medium md:block">{name}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="px-2 py-1.5">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          <p className="mt-1 text-xs font-medium text-primary">
            {roles.join(", ")}
          </p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/perfil">Meu perfil</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/certificados">Certificados</Link>
        </DropdownMenuItem>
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
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
    >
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
      onSubmit={(e) => {
        e.preventDefault();
        navigate({ to: "/busca", search: { q: value } });
      }}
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

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const mobileItems = MOBILE_NAV.filter((i) =>
    i.to === "/dashboard" || i.to === "/progresso" ? !!user : true,
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] flex-col border-r border-border/60 bg-sidebar pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] lg:flex">
        <div className="flex h-[72px] items-center px-5">
          <Logo />
        </div>
        <div className="flex-1 overflow-y-auto px-3">
          <NavList />
        </div>

        <div className="p-3">
          <SosCentralButton />
        </div>
      </aside>

      <div className="lg:pl-[256px]">
        <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex h-16 lg:h-[72px] max-w-6xl items-center gap-1 sm:gap-3 pl-2 pr-4 sm:px-6">
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Abrir menu"
            >
              <Menu className="size-5" />
            </Button>
            <div className="lg:hidden shrink-0">
              <Logo compact />
            </div>

            <div className="min-w-0 flex-1">
              <SearchBar />
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              {isOffline && (
                <div className="flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  <WifiOff className="size-3.5" />
                  <span className="sr-only sm:not-sr-only">Sem internet</span>
                </div>
              )}
              <Button asChild variant="ghost" size="icon" className="md:hidden">
                <Link to="/busca" search={{ q: "" }} aria-label="Buscar">
                  <Search className="size-5" />
                </Link>
              </Button>
              {user && <NotificationCenter />}
              <div className="hidden sm:block">
                <ThemeToggle />
              </div>
              <UserMenu />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:pt-8 lg:pb-16">
          {children}
        </main>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="left"
          className="flex w-[280px] flex-col gap-0 bg-sidebar p-0 [&>button]:hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
        >
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="flex h-16 items-center justify-between pl-4 pr-2">
            <Logo />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setOpen(false)}
              aria-label="Fechar menu"
            >
              <X className="size-5" />
            </Button>
          </div>
          <div className="flex flex-1 flex-col overflow-y-auto px-3">
            <NavList onNavigate={() => setOpen(false)} />
          </div>

          <div className="p-3">
            {/* The header theme toggle is hidden below `sm`, so phones get it here. */}
            <div className="mb-2 flex items-center justify-between pl-3 sm:hidden">
              <span className="text-sm font-semibold text-muted-foreground">Aparência</span>
              <ThemeToggle />
            </div>
            <SosCentralButton onClick={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur lg:hidden pb-[env(safe-area-inset-bottom)]"
        aria-label="Navegação rápida"
      >
        <div
          className="grid h-full"
          style={{ gridTemplateColumns: `repeat(${mobileItems.length}, minmax(0, 1fr))` }}
        >
          {mobileItems.map((item) => {
            const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
            const isSos = item.to === "/consulta";
            return (
              <Link
                key={item.to}
                to={item.to}
                search={item.to === "/busca" ? { q: "" } : undefined}
                className={cn(
                  "relative flex min-h-[60px] min-w-0 flex-col items-center justify-center gap-1 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40",
                  active || isSos ? "text-primary" : "text-muted-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                <span
                  className={cn(
                    "grid h-7 w-12 place-items-center rounded-full",
                    isSos && "bg-primary text-primary-foreground",
                  )}
                >
                  <item.icon className="size-5" aria-hidden />
                </span>
                <span className="w-full truncate px-0.5 text-center leading-none">
                  {item.label}
                </span>
                {active && (
                  <motion.span
                    layoutId="mobileActiveIndicator"
                    className="pointer-events-none absolute inset-x-0 -top-px mx-auto h-0.5 w-10 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    aria-hidden
                  />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 flex-1">
        {eyebrow && <div className="mb-2">{eyebrow}</div>}
        <h1 className="text-[length:var(--text-fluid-2xl)] font-extrabold leading-tight text-foreground">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 items-center gap-2 sm:gap-3 self-start sm:self-auto pt-1 sm:pt-0">
          {actions}
        </div>
      )}
    </div>
  );
}

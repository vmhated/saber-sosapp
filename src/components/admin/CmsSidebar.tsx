import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ChevronRight,
  ChevronDown,
  BookOpen,
  FileText,
  Video,
  Search,
  Folder,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useModules, useLessons } from "@/hooks/use-platform";
import { cn } from "@/lib/utils";

interface CmsSidebarProps {
  currentModuleId?: string;
  currentLessonId?: string;
  onSelectModule?: (moduleId: string) => void;
  onSelectLesson?: (moduleId: string, lessonId: string) => void;
  className?: string;
}

export function CmsSidebar({ currentModuleId, currentLessonId, className }: CmsSidebarProps) {
  const { data: modules, isLoading: loadingModules } = useModules(true);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => {
    return currentModuleId ? { [currentModuleId]: true } : {};
  });
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredModules = modules?.filter(
    (m) =>
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      m.summary?.toLowerCase().includes(search.toLowerCase()),
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-card border-r border-border/80 text-foreground w-72 shrink-0 select-none pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] lg:p-0">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-border/60 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-black text-sm tracking-tight text-foreground">
            <div className="size-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <BookOpen className="size-4" />
            </div>
            <span>Estrutura Educacional</span>
          </div>
          <Badge
            variant="outline"
            className="text-[10px] font-bold px-2 py-0.5 rounded-full border-border"
          >
            {modules?.length || 0} Módulos
          </Badge>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
          <Input
            placeholder="Filtrar módulos ou aulas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-xs rounded-xl bg-muted/40 border-border/60"
          />
        </div>
      </div>

      {/* Modules & Lessons Tree */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1 text-xs">
        {loadingModules ? (
          <div className="p-4 text-center text-muted-foreground text-xs font-semibold">
            Carregando estrutura...
          </div>
        ) : filteredModules?.length === 0 ? (
          <div className="p-4 text-center text-muted-foreground text-xs">
            Nenhum módulo encontrado.
          </div>
        ) : (
          filteredModules?.map((mod, idx) => {
            const isExpanded = expandedModules[mod.id] ?? mod.id === currentModuleId;
            const isSelected = mod.id === currentModuleId && !currentLessonId;

            return (
              <ModuleTreeNode
                key={mod.id}
                module={mod}
                moduleIndex={idx + 1}
                isExpanded={isExpanded}
                isSelected={isSelected}
                currentLessonId={currentLessonId}
                onToggleExpand={(e) => toggleExpand(mod.id, e)}
              />
            );
          })
        )}
      </div>

      {/* Sidebar Footer Action */}
      <div className="p-3 border-t border-border/60 bg-muted/20 flex items-center justify-between">
        <Link
          to="/admin/modules"
          className="text-[11px] font-bold text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors"
        >
          <Folder className="size-3.5 text-primary" /> Gerenciar Módulos
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className={cn("hidden lg:block h-full", className)}>{sidebarContent}</div>

      {/* Mobile Drawer Button */}
      <div className="lg:hidden fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4 z-40">
        <Button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-full shadow-lg font-bold text-xs bg-primary text-white gap-2 h-11 px-4"
        >
          {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          <span>Estrutura</span>
        </Button>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex"
          onClick={() => setMobileOpen(false)}
        >
          <div className="h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}

function ModuleTreeNode({
  module,
  moduleIndex,
  isExpanded,
  isSelected,
  currentLessonId,
  onToggleExpand,
}: {
  module: any;
  moduleIndex: number;
  isExpanded: boolean;
  isSelected: boolean;
  currentLessonId?: string;
  onToggleExpand: (e: React.MouseEvent) => void;
}) {
  const { data: lessons } = useLessons(module.id, true);

  return (
    <div className="space-y-0.5">
      {/* Module Header Row */}
      <div
        className={cn(
          "group flex items-center justify-between px-2.5 py-2 rounded-xl transition-all font-bold cursor-pointer",
          isSelected
            ? "bg-primary/10 text-primary border border-primary/20"
            : "hover:bg-muted/40 text-foreground",
        )}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleExpand(e);
            }}
            aria-label={isExpanded ? "Recolher módulo" : "Expandir módulo"}
            className="size-5 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground shrink-0"
          >
            {isExpanded ? (
              <ChevronDown className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )}
          </button>

          <Link
            to={`/admin/modules/${module.id}/edit` as any}
            className="flex items-center gap-2 min-w-0 flex-1"
          >
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest shrink-0">
              M{moduleIndex}
            </span>

            <span className="truncate text-xs font-bold">{module.title}</span>
          </Link>
        </div>

        <Badge
          variant="outline"
          className={cn(
            "text-[9px] px-1.5 py-0 font-extrabold uppercase shrink-0 border-border/60",
            module.status === "published"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
              : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
          )}
        >
          {module.status === "published" ? "Pub" : "Rasc"}
        </Badge>
      </div>

      {/* Expanded Lessons List */}
      {isExpanded && (
        <div className="pl-6 space-y-0.5 border-l border-border/50 ml-3.5 my-1">
          {lessons?.length === 0 ? (
            <div className="py-1 px-2 text-[11px] text-muted-foreground italic">
              Nenhuma aula cadastrada.
            </div>
          ) : (
            lessons?.map((les, lIdx) => {
              const isLessonActive = les.id === currentLessonId;

              return (
                <Link
                  key={les.id}
                  to={`/admin/modules/${module.id}/lessons/${les.id}/edit` as any}
                  className={cn(
                    "flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all group",
                    isLessonActive
                      ? "bg-primary text-white font-extrabold shadow-xs"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/30",
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {les.kind === "video" ? (
                      <Video
                        className={cn(
                          "size-3 shrink-0",
                          isLessonActive ? "text-white" : "text-primary",
                        )}
                      />
                    ) : (
                      <FileText
                        className={cn(
                          "size-3 shrink-0",
                          isLessonActive ? "text-white" : "text-amber-500",
                        )}
                      />
                    )}
                    <span className="truncate">
                      {lIdx + 1}. {les.title}
                    </span>
                  </div>

                  <span className="text-[9px] opacity-70 shrink-0 font-mono">
                    {les.status === "published" ? "✓" : "○"}
                  </span>
                </Link>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

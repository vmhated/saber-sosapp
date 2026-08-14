import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Phone, MapPin, Navigation, Info, Shield, Search, ChevronRight, BookOpen, Video, FileText, AlertTriangle, ArrowRight, X } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { fetchEmergencyServices, fetchProfile, qk, globalSearch, SearchResult, fetchQuickReference } from "@/lib/queries";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/consulta/")({
  head: () => ({
    meta: [
      { title: "Consulta e Biblioteca — S.O.S Saber" },
      { name: "description", content: "Biblioteca inteligente de primeiros socorros: pesquise aulas, situações e guias práticos." },
    ],
  }),
  component: ConsultationPage,
});

const EMERGENCY_NUMBERS = [
  { name: "SAMU", number: "192", desc: "Urgência Médica", icon: "🚑" },
  { name: "Bombeiros", number: "193", desc: "Resgates e Incêndios", icon: "🚒" },
  { name: "Polícia", number: "190", desc: "Segurança", icon: "🚓" },
];

const CATEGORIES = [
  { name: "Parada Cardíaca", icon: "🫀", query: "parada" },
  { name: "Engasgos", icon: "😮‍💨", query: "engasgo" },
  { name: "Hemorragias", icon: "🩸", query: "hemorragia" },
  { name: "Queimaduras", icon: "🔥", query: "queimadura" },
  { name: "Convulsões", icon: "🧠", query: "convulsao" },
  { name: "Traumas", icon: "🦴", query: "trauma" },
];

function ConsultationPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ["global-search", searchQuery],
    queryFn: () => globalSearch(searchQuery),
    enabled: searchQuery.length >= 2,
  });

  const { data: quickRefs } = useQuery({
    queryKey: qk.quickRef(),
    queryFn: () => fetchQuickReference(),
  });

  const filteredResults = useMemo(() => {
    if (!searchResults) return [];
    if (activeFilter === "all") return searchResults;
    return searchResults.filter(r => {
      if (activeFilter === "MODULE") return r.type === "MODULE";
      if (activeFilter === "LESSON") return r.type === "LESSON" || r.type === "PDF";
      if (activeFilter === "SITUATION") return r.type === "SITUATION";
      return true;
    });
  }, [searchResults, activeFilter]);

  const handleCategoryClick = (query: string) => {
    setSearchQuery(query);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Hero Search Section */}
      <section className="bg-primary/5 border-b border-primary/10 pt-12 pb-16">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <Badge variant="outline" className="mb-4 border-primary/20 text-primary bg-primary/5 px-3 py-1">
            Biblioteca Inteligente
          </Badge>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl mb-4">
            Consulte o que você precisa
          </h1>
          <p className="text-muted-foreground text-lg mb-8 max-w-2xl mx-auto">
            Encontre rapidamente conteúdos de primeiros socorros disponíveis no S.O.S Saber.
          </p>

          <div className="relative max-w-2xl mx-auto group">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search className="size-6 text-muted-foreground group-focus-within:text-primary transition-colors" />
            </div>
            <Input
              type="text"
              placeholder="Pesquise por assunto, situação ou palavra-chave..."
              className="h-16 pl-12 pr-12 text-lg rounded-2xl shadow-premium border-primary/10 focus-visible:ring-primary focus-visible:border-primary transition-all bg-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-4 flex items-center text-muted-foreground hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            )}
          </div>
          
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <span className="text-xs font-medium text-muted-foreground mr-2 mt-1.5">Sugestões:</span>
            {["RCP", "Queimadura", "Engasgo", "Corte", "Desmaio"].map(tag => (
              <button 
                key={tag}
                onClick={() => setSearchQuery(tag)}
                className="text-xs bg-white border border-border px-3 py-1 rounded-full hover:border-primary/30 hover:text-primary transition-colors"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 -mt-8">
        {searchQuery.length >= 2 ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Search Results */}
            <div className="bg-white rounded-3xl shadow-premium border border-border p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl font-bold">Resultados para "{searchQuery}"</h2>
                  <p className="text-sm text-muted-foreground">{filteredResults.length} itens encontrados</p>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "all", label: "Todos" },
                    { id: "MODULE", label: "Módulos" },
                    { id: "LESSON", label: "Aulas" },
                    { id: "SITUATION", label: "Situações" },
                  ].map(f => (
                    <Button
                      key={f.id}
                      variant={activeFilter === f.id ? "default" : "outline"}
                      size="sm"
                      onClick={() => setActiveFilter(f.id)}
                      className="rounded-full h-8 px-4"
                    >
                      {f.label}
                    </Button>
                  ))}
                </div>
              </div>

              {isSearching ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
                </div>
              ) : filteredResults.length > 0 ? (
                <div className="grid gap-4">
                  {filteredResults.map((result) => (
                    <SearchResultCard key={`${result.type}-${result.id}`} result={result} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <div className="size-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="size-10 text-muted-foreground/50" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">Não encontramos conteúdos para essa busca</h3>
                  <p className="text-muted-foreground max-w-md mx-auto mb-8">
                    Tente usar termos mais genéricos ou explore as categorias abaixo.
                  </p>
                  <Button variant="outline" onClick={() => setSearchQuery("")} className="rounded-full">
                    Ver todas as categorias
                  </Button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid gap-8">
            {/* Standard Emergency Numbers (Fixed) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {EMERGENCY_NUMBERS.map((n) => (
                <a 
                  key={n.number} 
                  href={`tel:${n.number}`}
                  className="bg-white p-5 rounded-2xl border border-primary/10 shadow-sm hover:shadow-md transition-all group flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-3xl grayscale group-hover:grayscale-0 transition-all">{n.icon}</span>
                    <div>
                      <p className="text-xs font-bold text-primary uppercase tracking-wider">{n.desc}</p>
                      <p className="text-xl font-black">{n.name}</p>
                    </div>
                  </div>
                  <div className="text-2xl font-black text-primary group-hover:scale-110 transition-transform">{n.number}</div>
                </a>
              ))}
            </div>

            {/* Categories Grid */}
            <div>
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <BookOpen className="size-6 text-primary" /> Categorias
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.name}
                    onClick={() => handleCategoryClick(cat.query)}
                    className="flex flex-col items-center justify-center p-6 bg-white rounded-2xl border border-border hover:border-primary/30 hover:shadow-soft transition-all group"
                  >
                    <span className="text-4xl mb-3 group-hover:scale-110 transition-transform">{cat.icon}</span>
                    <span className="text-sm font-bold text-center">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Situations */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <AlertTriangle className="size-6 text-primary" /> E se acontecesse com você?
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {quickRefs?.slice(0, 4).map((ref) => (
                  <Card key={ref.id} className="overflow-hidden border-border hover:border-primary/20 transition-colors cursor-pointer group" onClick={() => handleCategoryClick(ref.title)}>
                    <CardHeader className="pb-2">
                      <Badge variant="secondary" className="w-fit mb-2">{ref.category}</Badge>
                      <CardTitle className="text-lg group-hover:text-primary transition-colors">{ref.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground line-clamp-2">{ref.summary}</p>
                      <div className="mt-4 flex items-center text-xs font-bold text-primary">
                        VER CONDUTA <ArrowRight className="size-3 ml-1 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Units & Support Section */}
            <div className="bg-primary/5 rounded-3xl p-8 sm:p-12 text-center border border-primary/10">
              <MapPin className="size-12 text-primary mx-auto mb-6" />
              <h2 className="text-3xl font-bold mb-4">Unidades & Suporte Local</h2>
              <p className="text-muted-foreground max-w-xl mx-auto mb-10 text-lg">
                Precisa encontrar um hospital ou posto de saúde agora? Utilize nossa ferramenta de localização de unidades verificadas.
              </p>
              <Button asChild size="lg" className="rounded-full px-10 h-14 text-lg">
                <Link to="/consulta">Consultar Unidades Próximas</Link>
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Notice */}
      <footer className="mt-20 border-t border-border pt-12">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl mx-auto italic">
            "O conteúdo do S.O.S Saber possui finalidade educacional e não substitui avaliação ou atendimento de profissionais de saúde."
          </p>
        </div>
      </footer>
    </div>
  );
}

function SearchResultCard({ result }: { result: SearchResult }) {
  const Icon = {
    MODULE: BookOpen,
    LESSON: Video,
    SITUATION: AlertTriangle,
    QUICK_REF: Shield,
    PDF: FileText,
  }[result.type] || Info;

  const typeLabels = {
    MODULE: "Módulo",
    LESSON: "Aula",
    SITUATION: "Situação",
    QUICK_REF: "Referência",
    PDF: "Material PDF",
  };

  const typeColors = {
    MODULE: "bg-blue-100 text-blue-700",
    LESSON: "bg-green-100 text-green-700",
    SITUATION: "bg-red-100 text-red-700",
    QUICK_REF: "bg-purple-100 text-purple-700",
    PDF: "bg-orange-100 text-orange-700",
  }[result.type] || "bg-muted text-muted-foreground";

  return (
    <Link 
      to={result.url as any}
      params={result.type === 'LESSON' || result.type === 'PDF' || result.type === 'SITUATION' 
        ? { slug: result.moduleSlug!, lessonSlug: result.lessonSlug! } 
        : result.type === 'MODULE' 
          ? { slug: result.slug! } 
          : undefined
      }
      className="flex items-start gap-5 p-5 rounded-2xl border border-border bg-white hover:border-primary/20 hover:shadow-soft transition-all group"
    >
      <div className={cn("size-12 rounded-xl flex items-center justify-center shrink-0", typeColors)}>
        <Icon className="size-6" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <Badge variant="outline" className={cn("text-[10px] uppercase font-bold tracking-wider py-0", typeColors, "border-none")}>
            {typeLabels[result.type]}
          </Badge>
          {result.moduleTitle && (
            <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
              • Módulo: {result.moduleTitle}
            </span>
          )}
        </div>
        <h3 className="text-lg font-bold group-hover:text-primary transition-colors leading-snug">{result.title}</h3>
        <p className="text-sm text-muted-foreground mt-1 line-clamp-2 leading-relaxed">{result.description}</p>
      </div>
      <ChevronRight className="size-5 text-muted-foreground self-center group-hover:text-primary group-hover:translate-x-1 transition-all" />
    </Link>
  );
}

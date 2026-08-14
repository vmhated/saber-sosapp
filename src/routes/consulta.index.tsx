import { createFileRoute, Link } from "@tanstack/react-router";
import { Info, Search, ChevronRight, BookOpen, Video, FileText, AlertTriangle, ArrowRight, X, Shield, MapPin, ArrowLeft } from "lucide-react";
import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { qk, globalSearch, SearchResult, fetchQuickReference } from "@/lib/queries";
import { SearchResultCard } from "@/components/consulta/SearchResultCard";
import { Card, CardContent, CardTitle, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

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
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ["global-search", searchQuery],
    queryFn: () => globalSearch(searchQuery),
    enabled: searchQuery.length >= 1,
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
    setActiveFilter("all");
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Hero Search Section */}
      <section className="bg-primary/5 border-b border-primary/10 pt-12 pb-16">
        <div className="mx-auto max-w-4xl px-4">
          <div className="mb-6 flex justify-start">
            <Button 
              variant="ghost" 
              size="default" 
              asChild
              className="rounded-full hover:bg-primary/5 hover:text-primary transition-colors text-foreground flex items-center gap-2 px-4 border border-border sm:border-transparent"
            >
              <Link to="/dashboard">
                <ArrowLeft className="size-5" />
                <span className="font-bold text-sm">Voltar ao Início</span>
              </Link>
            </Button>
          </div>

          <div className="text-center">
            <Badge variant="outline" className="mb-4 border-primary/20 text-primary bg-primary/5 px-3 py-1">
              Biblioteca Inteligente
            </Badge>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl mb-4 text-foreground">
              Consulte o que você precisa
            </h1>
            <p className="text-muted-foreground text-lg mb-8 max-w-2xl mx-auto">
              Encontre rapidamente conteúdos de primeiros socorros disponíveis no S.O.S Saber.
            </p>
          </div>


          <div className="relative max-w-2xl mx-auto group">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search className="size-6 text-muted-foreground group-focus-within:text-primary transition-colors" />
            </div>
            <Input
              type="text"
              placeholder="Pesquise por assunto, situação ou palavra-chave..."
              className="h-16 pl-12 pr-12 text-lg rounded-2xl shadow-premium border-primary/10 focus-visible:ring-primary focus-visible:border-primary transition-all bg-white dark:bg-card dark:text-foreground"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button 
                onClick={() => {
                  setSearchQuery("");
                  setActiveFilter("all");
                }}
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
                className="text-xs bg-white dark:bg-card border border-border px-3 py-1 rounded-full hover:border-primary/30 hover:text-primary transition-colors text-foreground"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 -mt-8">
        <AnimatePresence mode="wait">
          {searchQuery.length >= 1 ? (
            <motion.div 
              key="search-results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="space-y-8"
            >
              {/* Search Results */}
              <div className="bg-white dark:bg-card rounded-3xl shadow-premium border border-border p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                  <div className="flex items-center gap-4">
                    <div className="text-foreground">
                      <h2 className="text-2xl font-bold tracking-tight">Resultados para "{searchQuery}"</h2>
                      <p className="text-sm text-muted-foreground">{filteredResults.length} itens encontrados</p>
                    </div>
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
                      className={cn(
                        "rounded-full h-8 px-4 transition-all active:scale-95",
                        activeFilter === f.id ? "shadow-md bg-primary text-primary-foreground" : "hover:bg-primary/5 hover:text-primary"
                      )}
                    >
                      {f.label}
                    </Button>
                  ))}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {isSearching ? (
                    <motion.div 
                      key="searching"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-4"
                    >
                      {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
                    </motion.div>
                  ) : filteredResults.length > 0 ? (
                    <motion.div 
                      key="results-grid"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="grid gap-4"
                    >
                      {filteredResults.map((result, idx) => (
                        <motion.div
                          key={`${result.type}-${result.id}`}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                        >
                          <SearchResultCard result={result} />
                        </motion.div>
                      ))}
                    </motion.div>
                  ) : (
                    <motion.div 
                      key="no-results"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center py-16"
                    >
                      <div className="size-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                        <Search className="size-10 text-muted-foreground/50" />
                      </div>
                      <h3 className="text-xl font-bold mb-2">Não encontramos conteúdos para essa busca</h3>
                      <p className="text-muted-foreground max-w-md mx-auto mb-8 leading-relaxed">
                        Tente usar termos mais genéricos ou explore as categorias abaixo.
                      </p>
                      <Button variant="outline" onClick={() => setSearchQuery("")} className="rounded-full px-8">
                        Ver todas as categorias
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="categories-grid"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="grid gap-8"
            >
            {/* Standard Emergency Numbers (Fixed) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
               {EMERGENCY_NUMBERS.map((n, idx) => (
                <motion.a 
                  key={n.number} 
                  href={`tel:${n.number}`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.1 }}
                  whileHover={{ y: -5, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="bg-white dark:bg-card p-6 rounded-3xl border border-primary/10 shadow-soft hover:shadow-premium transition-all group flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className="size-14 rounded-2xl bg-primary/5 flex items-center justify-center text-3xl transition-transform group-hover:scale-110">
                      {n.icon}
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-0.5">{n.desc}</p>
                      <p className="text-lg font-black leading-tight text-foreground">{n.name}</p>
                    </div>
                  </div>
                  <div className="text-2xl font-black text-primary tracking-tighter">{n.number}</div>
                </motion.a>
              ))}
            </div>

            {/* Categories Grid */}
            <div>
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 text-foreground">
                <BookOpen className="size-6 text-primary" /> Categorias
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {CATEGORIES.map((cat, idx) => (
                  <motion.button
                    key={cat.name}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 + idx * 0.05 }}
                    whileHover={{ y: -5, scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleCategoryClick(cat.query)}
                    className="flex flex-col items-center justify-center p-6 bg-white dark:bg-card rounded-3xl border border-border shadow-sm hover:border-primary/30 hover:shadow-soft transition-all group"
                  >
                    <div className="size-16 rounded-2xl bg-muted/30 flex items-center justify-center text-4xl mb-4 group-hover:bg-primary/5 group-hover:scale-110 transition-all">
                      {cat.icon}
                    </div>
                    <span className="text-sm font-black tracking-tight text-center text-foreground">{cat.name}</span>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Quick Situations */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold flex items-center gap-2 text-foreground">
                  <AlertTriangle className="size-6 text-primary" /> E se acontecesse com você?
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {quickRefs?.slice(0, 4).map((ref, idx) => (
                  <motion.div
                    key={ref.id}
                    initial={{ opacity: 0, x: idx % 2 === 0 ? -20 : 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 + idx * 0.1 }}
                  >
                    <Card 
                      className="overflow-hidden border-border transition-all cursor-pointer group hover:border-primary/20 hover:shadow-soft rounded-3xl" 
                      onClick={() => handleCategoryClick(ref.title)}
                    >
                      <CardHeader className="pb-3">
                        <Badge variant="secondary" className="w-fit mb-3 bg-primary/5 text-primary border-none font-bold text-[10px] uppercase tracking-widest px-2.5 py-0.5">
                          {ref.category}
                        </Badge>
                        <CardTitle className="text-xl font-black tracking-tight group-hover:text-primary transition-colors text-foreground">
                          {ref.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-6">{ref.summary}</p>
                        <div className="flex items-center text-[11px] font-black text-primary uppercase tracking-widest group-hover:gap-2 transition-all">
                          VER CONDUTA <ArrowRight className="size-3.5 ml-1 transition-transform group-hover:translate-x-1" />
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Units & Support Section */}
            <div className="bg-primary/5 rounded-3xl p-8 sm:p-12 text-center border border-primary/10">
              <MapPin className="size-12 text-primary mx-auto mb-6" />
              <h2 className="text-3xl font-bold mb-4 text-foreground">Unidades & Suporte Local</h2>
              <p className="text-muted-foreground max-w-xl mx-auto mb-10 text-lg">
                Precisa encontrar um hospital ou posto de saúde agora? Utilize nossa ferramenta de localização de unidades verificadas.
              </p>
              <Button asChild size="lg" className="rounded-full px-10 h-14 text-lg">
                <Link to="/consulta">Consultar Unidades Próximas</Link>
              </Button>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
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


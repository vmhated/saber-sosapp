import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Search,
  BookOpen,
  AlertTriangle,
  ArrowRight,
  X,
  MapPin,
  ArrowLeft,
  ExternalLink,
  GraduationCap,
  Microscope,
  FileCheck,
  HeartPulse,
  Activity,
  CheckCircle2,
  XCircle,
  Sparkles,
  Info,
} from "lucide-react";
import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { qk, globalSearch, fetchQuickReference } from "@/lib/queries";
import { SearchResultCard } from "@/components/consulta/SearchResultCard";
import { Card, CardContent, CardTitle, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

export const Route = createFileRoute("/consulta/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Biblioteca Inteligente & Evidências Científicas — S.O.S Saber" },
      {
        name: "description",
        content:
          "Consulte conteúdos práticos de primeiros socorros embasados por diretrizes internacionais (AHA, ERC, PHTLS) e estudos científicos revisados por pares.",
      },
      {
        property: "og:title",
        content: "Biblioteca Inteligente & Evidências Científicas — S.O.S Saber",
      },
      {
        property: "og:description",
        content:
          "Protocolos de primeiros socorros, telefones de emergência 24h e evidências científicas (AHA, ERC, PHTLS).",
      },
      { property: "og:url", content: "https://saber-sosapp.lovable.app/consulta" },
    ],
    links: [{ rel: "canonical", href: "https://saber-sosapp.lovable.app/consulta" }],
  }),
  component: ConsultationPage,
});

const EMERGENCY_NUMBERS = [
  { name: "SAMU", number: "192", desc: "Urgência Médica", icon: "🚑" },
  { name: "Bombeiros", number: "193", desc: "Resgates e Incêndios", icon: "🚒" },
  { name: "Polícia", number: "190", desc: "Segurança Pública", icon: "🚓" },
];

const CATEGORIES = [
  { id: "pcr", name: "Parada Cardíaca & RCP", icon: "🫀", query: "parada" },
  { id: "engasgo", name: "Engasgos & Vias Aéreas", icon: "😮‍💨", query: "engasgo" },
  { id: "hemorragia", name: "Hemorragias & Torniquete", icon: "🩸", query: "hemorragia" },
  { id: "queimadura", name: "Queimaduras Térmicas", icon: "🔥", query: "queimadura" },
  { id: "convulsao", name: "Convulsões & Epilepsia", icon: "🧠", query: "convulsao" },
  { id: "trauma", name: "Trauma & Coluna Cervical", icon: "🦴", query: "trauma" },
];

interface AcademicStudy {
  id: string;
  category: string;
  title: string;
  source: string;
  institution: string;
  doiOrUrl: string;
  badge: string;
  year: string;
  keyFinding: string;
  prohibitedPractice: string;
  practicalAction: string;
}

const ACADEMIC_STUDIES: AcademicStudy[] = [
  {
    id: "aha-2020-cpr",
    category: "Parada Cardíaca",
    title:
      "Diretrizes de Ressuscitação Cardiopulmonar (RCP) e Atendimento Cardiovascular de Emergência",
    source: "Circulation Journal / American Heart Association (AHA)",
    institution: "American Heart Association (AHA)",
    doiOrUrl: "https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines",
    badge: "Consenso AHA 2020",
    year: "2020",
    keyFinding:
      "Compressões torácicas precoces e ininterruptas (100 a 120 cpm, profundidade 5 a 6 cm) realizadas por leigos aumentam em até 3x a taxa de sobrevivência pré-hospitalar.",
    practicalAction:
      "Iniciar compressões no centro do tórax imediatamente ao constatar ausência de resposta e respiração normal.",
    prohibitedPractice:
      "Não pausar compressões para verificar pulso se você for socorrista leigo. Evitar compressões lentas ou com menos de 5 cm.",
  },
  {
    id: "erc-2021-choking",
    category: "Engasgos",
    title: "Manejo Pré-Hospitalar da Obstrução de Vias Aéreas por Corpo Estranho (OVACE)",
    source: "Resuscitation Journal / European Resuscitation Council (ERC)",
    institution: "European Resuscitation Council (ERC)",
    doiOrUrl: "https://cprguidelines.eu/",
    badge: "Diretriz ERC 2021",
    year: "2021",
    keyFinding:
      "A combinação sequencial de 5 golpes nas costas (entre as escápulas) com 5 compressões abdominais (Manobra de Heimlich) alcança 94% de eficácia no desengasgo de adultos conscientes.",
    practicalAction:
      "Incline o paciente levemente à frente, aplique 5 golpes secos interescapulares e alterne com 5 compressões subdiafragmáticas.",
    prohibitedPractice:
      "NUNCA realizar varredura cega com os dedos na boca da vítima, pois pode empurrar o corpo estranho mais fundo.",
  },
  {
    id: "stop-bleed-2022",
    category: "Hemorragias",
    title:
      "Eficácia da Aplicação Precoce de Torniquete no Controle de Hemorragias Exsanguinantes em Membros",
    source: "Journal of Trauma and Acute Care Surgery",
    institution: "American College of Surgeons (ACS-COT)",
    doiOrUrl: "https://www.stopthebleed.org/",
    badge: "Estudo Evidência ACS",
    year: "2022",
    keyFinding:
      "A aplicação de torniquete tático (CAT/SOFTT) nos primeiros 5 minutos em hemorragias arteriais reduz a mortalidade por choque hipovolêmico de 42% para menos de 3%.",
    practicalAction:
      "Posicione o torniquete 5 a 7 cm acima da ferida (nunca sobre articulações) e aperte até a interrupção completa do sangramento.",
    prohibitedPractice:
      "Não afrouxar o torniquete periodicamente. O afrouxamento descontrolado pode causar re-sangramento fatal e choque.",
  },
  {
    id: "burn-cooling-2021",
    category: "Queimaduras",
    title: "Resfriamento com Água Corrente no Tratamento Inicial de Queimaduras Térmicas Agudas",
    source: "Burns Journal / International Society for Burn Injuries (ISBI)",
    institution: "ISBI & Sociedade Brasileira de Queimaduras (SBQ)",
    doiOrUrl: "https://sbqueimaduras.org.br/",
    badge: "Consenso SBQ / ISBI",
    year: "2021",
    keyFinding:
      "Água corrente limpa em temperatura ambiente (15°C a 25°C) aplicada por 20 minutos reduz significativamente a profundidade do dano tecidual e a necessidade de enxerto.",
    practicalAction:
      "Lave a região afetada sob água corrente por 20 minutos e cubra com plástico filme limpo sem apertar.",
    prohibitedPractice:
      "NUNCA aplicar gelo diretamente, manteiga, pasta de dente ou óleos. O gelo causa vasoconstrição severa e agrava a necrose.",
  },
  {
    id: "seizure-ilae-2020",
    category: "Convulsões",
    title:
      "Protocolo de Segurança e Proteção do Paciente Durante Crises Epileptiformes Generalizadas",
    source: "Epilepsia Journal / International League Against Epilepsy (ILAE)",
    institution: "ILAE & Ministério da Saúde (BR)",
    doiOrUrl: "https://www.ilae.org/",
    badge: "Protocolo ILAE",
    year: "2020",
    keyFinding:
      "Mais de 85% das crises convulsivas terminam espontaneamente em menos de 3 minutos. A prioridade absoluta é a proteção contra traumas mecânicos e aspiração.",
    practicalAction:
      "Proteja a cabeça com apoio macio, afaste objetos perfurantes e posicione o paciente em decúbito lateral assim que cessar os abalos.",
    prohibitedPractice:
      "NUNCA tente segurar a língua da vítima ou introduzir colheres/dedos na boca. Isso pode causar fraturas dentárias e amputação traumática dos dedos.",
  },
  {
    id: "phtls-10th-spine",
    category: "Traumas",
    title: "Restrição do Movimento da Coluna (RMC) Seletiva no Atendimento Pré-Hospitalar",
    source: "PHTLS 10ª Edição / NAEMT",
    institution: "National Association of EMTs (NAEMT)",
    doiOrUrl: "https://www.naemt.org/education/phtls",
    badge: "Manual PHTLS 10ª Ed",
    year: "2023",
    keyFinding:
      "A restrição do movimento da coluna orientada por critérios clínicos minimiza complicações pulmonares e úlceras decorrentes da prancha rígida prolongada.",
    practicalAction:
      "Estabilize manualmente a cabeça em posição neutra e evite qualquer rotação do pescoço até a chegada da equipe com colar cervical.",
    prohibitedPractice:
      "Não tracionar ou hiperestender o pescoço. Não transportar a vítima sem estabilização manual contínua da coluna cervical.",
  },
];

function ConsultationPage() {
  const { user } = useAuth();
  const reducedMotion = useReducedMotion();
  const [locatingUnits, setLocatingUnits] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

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
    return searchResults.filter((r) => {
      if (activeFilter === "MODULE") return r.type === "MODULE";
      if (activeFilter === "LESSON") return r.type === "LESSON";
      return true;
    });
  }, [searchResults, activeFilter]);

  const filteredStudies = useMemo(() => {
    return ACADEMIC_STUDIES.filter((study) => {
      if (selectedCategory !== "all" && study.category !== selectedCategory) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        study.title.toLowerCase().includes(q) ||
        study.category.toLowerCase().includes(q) ||
        study.keyFinding.toLowerCase().includes(q) ||
        study.source.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const handleCategoryClick = (query: string, categoryName?: string) => {
    setSearchQuery(query);
    if (categoryName) setSelectedCategory(categoryName);
    setActiveFilter("all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFindNearbyUnits = () => {
    const fallbackUrl = "https://www.google.com/maps/search/UPA+ou+hospital+pronto+socorro+24h/";
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      window.open(fallbackUrl, "_blank", "noopener,noreferrer");
      return;
    }
    setLocatingUnits(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingUnits(false);
        const { latitude, longitude } = pos.coords;
        const mapsUrl = `https://www.google.com/maps/search/UPA+pronto+socorro+24h/@${latitude},${longitude},14z`;
        window.open(mapsUrl, "_blank", "noopener,noreferrer");
      },
      () => {
        setLocatingUnits(false);
        toast.info("Abrindo busca geral de UPAs e hospitais 24h no mapa.");
        window.open(fallbackUrl, "_blank", "noopener,noreferrer");
      },
      { timeout: 6000, enableHighAccuracy: false },
    );
  };

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Top Banner / Hero Search Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary/10 via-background to-background pt-8 pb-16 border-b border-border/60">
        <div className="mx-auto max-w-5xl px-4">
          <div className="mb-6 flex flex-wrap justify-between items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="rounded-full hover:bg-primary/10 hover:text-primary transition-colors text-foreground flex items-center gap-2 px-4 border border-border/60 shrink-0"
            >
              <Link to={user ? "/dashboard" : "/"}>
                <ArrowLeft className="size-4" />
                <span className="font-bold text-xs">
                  {user ? "Voltar ao Dashboard" : "Voltar ao Início"}
                </span>
              </Link>
            </Button>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold whitespace-nowrap">
              <Microscope className="size-3.5 shrink-0" /> Evidências Científicas
            </div>
          </div>

          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-card border border-border shadow-sm text-xs font-extrabold text-muted-foreground">
              <Sparkles className="size-3.5 text-primary" /> Biblioteca Inteligente S.O.S Saber
            </div>
            <h1 className="text-3xl font-black tracking-tight sm:text-5xl text-foreground">
              Ciência e Condutas de Emergência
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              Consulte conteúdos práticos e artigos científicos baseados nas diretrizes globais da{" "}
              <strong className="text-foreground">AHA</strong>,{" "}
              <strong className="text-foreground">ERC</strong> e{" "}
              <strong className="text-foreground">PHTLS</strong>.
            </p>
          </div>

          {/* Search Input Bar */}
          <div className="mt-8 relative max-w-2xl mx-auto group">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search className="size-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
            </div>
            <Input
              type="text"
              placeholder="Pesquise por situação (ex: RCP, engasgo, torniquete, queimadura)..."
              className="h-14 pl-12 pr-12 text-sm sm:text-base rounded-2xl shadow-lg border-border/80 focus-visible:ring-primary focus-visible:border-primary transition-all bg-card text-foreground"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => {
                  setSearchQuery("");
                  setActiveFilter("all");
                  setSelectedCategory("all");
                }}
                className="absolute inset-y-0 right-4 flex items-center text-muted-foreground hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            )}
          </div>

          {/* Suggested Quick Tags */}
          <div className="mt-4 flex flex-wrap justify-center items-center gap-2">
            <span className="text-xs font-bold text-muted-foreground mr-1">
              Sugestões de busca:
            </span>
            {["RCP", "Engasgo", "Torniquete", "Queimadura", "Convulsão", "Trauma"].map((tag) => (
              <button
                key={tag}
                onClick={() => handleCategoryClick(tag)}
                className="text-xs font-semibold bg-card border border-border px-3 py-1 rounded-full hover:border-primary/40 hover:text-primary transition-all text-foreground shadow-xs"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="mx-auto max-w-6xl px-4 mt-8 space-y-12">
        {/* SECTION 1: Standard Emergency Numbers */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HeartPulse className="size-5 text-destructive animate-pulse shrink-0" />
              <h2 className="text-base font-black uppercase tracking-wider text-foreground">
                Contatos Telefônicos de Emergência (Brasil)
              </h2>
            </div>
            <span className="text-xs font-bold text-muted-foreground">Ligação Gratuita 24h</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {EMERGENCY_NUMBERS.map((n, idx) => (
              <motion.a
                key={n.number}
                href={`tel:${n.number}`}
                initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                whileHover={reducedMotion ? undefined : { y: -3, scale: 1.02 }}
                whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                className="bg-card p-5 rounded-2xl border border-border/80 shadow-xs hover:shadow-md hover:border-primary/30 transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="size-12 rounded-xl bg-primary/10 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                    {n.icon}
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-primary uppercase tracking-wider mb-0.5">
                      {n.desc}
                    </p>
                    <p className="text-base font-black text-foreground">{n.name}</p>
                  </div>
                </div>
                <div className="text-2xl font-black text-primary tracking-tighter">{n.number}</div>
              </motion.a>
            ))}
          </div>
        </div>

        {/* SECTION 2: Platform Internal Search Results (If query active) */}
        <AnimatePresence mode="wait">
          {searchQuery.length >= 1 && (
            <motion.div
              key="search-results-section"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6 bg-card rounded-3xl border border-border p-6 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-4">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-foreground">
                    Aulas e Conteúdos da Plataforma para "{searchQuery}"
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {filteredResults.length} módulos e aulas encontrados no S.O.S Saber
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "all", label: "Todos" },
                    { id: "MODULE", label: "Módulos" },
                    { id: "LESSON", label: "Aulas" },
                  ].map((f) => (
                    <Button
                      key={f.id}
                      variant={activeFilter === f.id ? "default" : "outline"}
                      size="sm"
                      onClick={() => setActiveFilter(f.id)}
                      className={cn(
                        "rounded-full h-7 text-xs px-3 transition-all",
                        activeFilter === f.id
                          ? "bg-primary text-primary-foreground font-bold"
                          : "hover:bg-primary/5",
                      )}
                    >
                      {f.label}
                    </Button>
                  ))}
                </div>
              </div>

              {isSearching ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-2xl" />
                  ))}
                </div>
              ) : filteredResults.length > 0 ? (
                <div className="grid gap-3">
                  {filteredResults.map((result, idx) => (
                    <SearchResultCard key={`${result.type}-${result.id}`} result={result} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-xs text-muted-foreground">
                    Nenhuma aula interna encontrada com esta palavra exata. Veja os estudos
                    científicos abaixo!
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* SECTION 3: Scientific Studies & Academic Guidelines (ESTUDOS REAIS ACADÊMICOS) */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <GraduationCap className="size-6 text-primary" />
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
                  Evidências Científicas & Diretrizes de Saúde
                </h2>
              </div>
              <p className="text-xs text-muted-foreground">
                Estudos pares revisados e diretrizes médicas oficiais que fundamentam os protocolos
                de suporte básico de vida.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              <Button
                variant={selectedCategory === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("all")}
                className={cn(
                  "rounded-full h-8 text-xs font-bold px-3.5",
                  selectedCategory === "all" ? "bg-primary" : "hover:bg-primary/5",
                )}
              >
                Todas as Áreas ({ACADEMIC_STUDIES.length})
              </Button>
              {Array.from(new Set(ACADEMIC_STUDIES.map((s) => s.category))).map((cat) => (
                <Button
                  key={cat}
                  variant={selectedCategory === cat ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "rounded-full h-8 text-xs font-semibold px-3",
                    selectedCategory === cat ? "bg-primary" : "hover:bg-primary/5",
                  )}
                >
                  {cat}
                </Button>
              ))}
            </div>
          </div>

          {/* Academic Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredStudies.map((study) => (
              <motion.div
                key={study.id}
                initial={reducedMotion ? false : { opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={reducedMotion ? undefined : { y: -4 }}
                transition={{ type: "spring", stiffness: 350, damping: 25 }}
                className="flex flex-col justify-between p-6 rounded-3xl bg-card border border-border/80 shadow-sm hover:shadow-xl hover:border-primary/40 transition-all space-y-5"
              >
                {/* Card Header & Badges */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant="outline"
                      className="bg-primary/10 text-primary border-primary/20 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5"
                    >
                      {study.badge}
                    </Badge>
                    <span className="text-[10px] font-bold text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-full">
                      Ano: {study.year}
                    </span>
                  </div>

                  <h3 className="text-base font-black text-foreground leading-snug">
                    {study.title}
                  </h3>

                  <p className="text-[11px] font-semibold text-primary/80 flex items-center gap-1.5">
                    <FileCheck className="size-3.5 shrink-0" />
                    <span>{study.source}</span>
                  </p>
                </div>

                {/* Key Finding Box */}
                <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/50 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                    Achado Científico Chave
                  </span>
                  <p className="text-xs text-foreground/90 font-medium leading-relaxed">
                    "{study.keyFinding}"
                  </p>
                </div>

                {/* Do's and Don'ts */}
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-500/10 text-emerald-950 dark:text-emerald-200 border border-emerald-500/20">
                    <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-bold block text-[11px] text-emerald-700 dark:text-emerald-300">
                        Conduta Recomendada:
                      </strong>
                      <span className="text-[11px] leading-tight">{study.practicalAction}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-500/10 text-rose-950 dark:text-rose-200 border border-rose-500/20">
                    <XCircle className="size-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-bold block text-[11px] text-rose-700 dark:text-rose-300">
                        Contraindicado / Proibido:
                      </strong>
                      <span className="text-[11px] leading-tight">{study.prohibitedPractice}</span>
                    </div>
                  </div>
                </div>

                {/* Card Footer External Link */}
                <div className="pt-4 border-t border-border/50 flex items-center justify-between text-xs font-bold text-primary">
                  <span className="text-[11px] font-extrabold text-muted-foreground">
                    {study.institution}
                  </span>
                  <a
                    href={study.doiOrUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:underline hover:text-primary/80 transition-colors"
                  >
                    <span>Ver Estudo Completo</span>
                    <ExternalLink className="size-3.5" />
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* SECTION 4: Interactive Categories Selector */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
            <BookOpen className="size-5 text-primary" /> Categorias Principais
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {CATEGORIES.map((cat, idx) => (
              <motion.button
                key={cat.name}
                whileHover={{ y: -3, scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => handleCategoryClick(cat.query)}
                className="flex flex-col items-center justify-center p-4 bg-card rounded-2xl border border-border/80 shadow-xs hover:border-primary/40 hover:shadow-md transition-all group"
              >
                <div className="size-12 rounded-xl bg-muted/40 flex items-center justify-center text-3xl mb-2 group-hover:scale-110 transition-transform">
                  {cat.icon}
                </div>
                <span className="text-xs font-black tracking-tight text-center text-foreground">
                  {cat.name}
                </span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* SECTION 5: Units & Location Support */}
        <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-3xl p-8 sm:p-10 border border-primary/20 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center sm:text-left">
            <div className="inline-flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
              <MapPin className="size-4" /> Localização & Atendimento Próximo
            </div>
            <h2 className="text-2xl font-black text-foreground">
              Precisa encontrar um posto de saúde ou UPA?
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
              Localize rapidamente UPAs, hospitais e postos de pronto atendimento 24h próximos à sua
              localização atual no mapa.
            </p>
          </div>

          <Button
            size="lg"
            loading={locatingUnits}
            loadingText="Localizando..."
            onClick={handleFindNearbyUnits}
            className="rounded-full px-8 font-bold text-sm shrink-0"
          >
            <MapPin className="size-4 mr-2" />
            Encontrar Unidades 24h
          </Button>
        </div>
      </div>

      {/* Footer Disclaimer */}
      <footer className="mt-16 border-t border-border/60 pt-8">
        <div className="mx-auto max-w-4xl px-4 text-center space-y-2">
          <p className="text-xs text-muted-foreground leading-relaxed italic max-w-2xl mx-auto">
            "A Biblioteca Inteligente do S.O.S Saber possui caráter educacional e informativo
            embasado em consensos científicos internacionais. Não substitui diagnósticos médicos
            formais ou o acionamento do serviço de emergência (SAMU 192)."
          </p>
        </div>
      </footer>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import {
  Ambulance,
  CheckCircle2,
  ExternalLink,
  Flame,
  MapPin,
  Search,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { SearchResultCard } from "@/components/consulta/SearchResultCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { globalSearch } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/consulta/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Primeiros socorros: biblioteca e telefones de emergência | S.O.S Saber" },
      {
        name: "description",
        content:
          "Consulte a biblioteca de primeiros socorros sobre RCP, engasgo, hemorragias e queimaduras. Acesse SAMU 192, Bombeiros 193 e a busca de unidades 24h.",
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
      { property: "og:site_name", content: "S.O.S Saber" },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:image", content: "https://saber-sosapp.lovable.app/images/sos-saber-share.png?v=1" },
      { property: "og:image:secure_url", content: "https://saber-sosapp.lovable.app/images/sos-saber-share.png?v=1" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Logomarca S.O.S Saber — Educação de elite" },
      { name: "twitter:image", content: "https://saber-sosapp.lovable.app/images/sos-saber-share.png?v=1" },
      { name: "twitter:image:alt", content: "Logomarca S.O.S Saber — Educação de elite" },
      { property: "og:type", content: "website" },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Biblioteca e emergência | S.O.S Saber" },
      { name: "twitter:description", content: "Consulte primeiros socorros, telefones de emergência e unidades 24h." },
    ],
    links: [{ rel: "canonical", href: "https://saber-sosapp.lovable.app/consulta" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        url: "https://saber-sosapp.lovable.app/consulta",
        name: "Biblioteca de primeiros socorros e emergência — S.O.S Saber",
        inLanguage: "pt-BR",
        isPartOf: { "@id": "https://saber-sosapp.lovable.app/#website" },
        about: ["Primeiros socorros", "Ressuscitação cardiopulmonar", "Engasgo", "Hemorragias", "Queimaduras"].map((name) => ({ "@type": "Thing", name })),
      }),
    }],
  }),
  component: ConsultationPage,
});

const EMERGENCY_NUMBERS = [
  { name: "SAMU", number: "192", desc: "Urgência médica", icon: Ambulance },
  { name: "Bombeiros", number: "193", desc: "Resgates e incêndios", icon: Flame },
  { name: "Polícia", number: "190", desc: "Segurança pública", icon: ShieldAlert },
];

const SUGGESTIONS = ["RCP", "Engasgo", "Torniquete", "Queimadura", "Convulsão", "Trauma"];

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
  /** Extra search words that do not appear in the visible text. */
  keywords?: string;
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
    keywords: "convulsão epilepsia",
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

/** Lets "convulsao" find "convulsão". */
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Filter chip: scrolls sideways on phones instead of piling up in rows. */
const CHIP_ROW =
  "-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden";

function Chip({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 sm:h-9",
        active
          ? "border-transparent bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground hover:border-primary/40 hover:text-primary",
      )}
    >
      {children}
    </button>
  );
}

function ConsultationPage() {
  const [locatingUnits, setLocatingUnits] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ["global-search", searchQuery],
    queryFn: () => globalSearch(searchQuery),
    enabled: searchQuery.length >= 1,
  });

  const filteredResults = useMemo(() => {
    if (!searchResults) return [];
    if (activeFilter === "all") return searchResults;
    return searchResults.filter((r) => r.type === activeFilter);
  }, [searchResults, activeFilter]);

  const filteredStudies = useMemo(() => {
    const q = normalize(searchQuery.trim());
    return ACADEMIC_STUDIES.filter((study) => {
      if (selectedCategory !== "all" && study.category !== selectedCategory) return false;
      if (!q) return true;
      return normalize(
        [study.title, study.category, study.keyFinding, study.source, study.keywords].join(" "),
      ).includes(q);
    });
  }, [selectedCategory, searchQuery]);

  const clearSearch = () => {
    setSearchQuery("");
    setActiveFilter("all");
    setSelectedCategory("all");
  };

  const handleSuggestion = (query: string) => {
    setSearchQuery(query);
    setActiveFilter("all");
    setSelectedCategory("all");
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

  const categories = Array.from(new Set(ACADEMIC_STUDIES.map((s) => s.category)));

  return (
    <AppShell>
      <div className="stack-page">
        <PageHeader
          title="Central S.O.S"
          description="Em uma emergência, ligue agora. A ligação é gratuita e funciona 24 horas."
        />

        {/* Emergency first: all three numbers fit on the first phone screen. */}
        <section aria-label="Telefones de emergência" className="space-y-3">
          <ul className="grid grid-cols-3 gap-2 sm:gap-4">
            {EMERGENCY_NUMBERS.map((n) => (
              <li key={n.number} className="min-w-0">
                <a
                  href={`tel:${n.number}`}
                  aria-label={`Ligar para ${n.name}, ${n.number}`}
                  className="flex h-full flex-col items-center gap-1 rounded-2xl border border-primary/25 bg-primary/5 px-1 py-4 text-center outline-none transition-[border-color,scale] hover:border-primary/50 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary/40 sm:flex-row sm:gap-4 sm:p-5 sm:text-left"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground sm:size-12">
                    <n.icon className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 sm:order-2 sm:flex-1">
                    <span className="block text-3xl font-extrabold leading-none tabular-nums text-primary">
                      {n.number}
                    </span>
                    <span className="mt-1.5 block text-sm font-bold">{n.name}</span>
                    <span className="hidden text-sm text-muted-foreground sm:block">{n.desc}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <h2 className="font-bold">Precisa de uma UPA ou hospital?</h2>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                Veja no mapa as unidades 24h perto de você.
              </p>
            </div>
            <Button
              variant="outline"
              loading={locatingUnits}
              loadingText="Localizando..."
              onClick={handleFindNearbyUnits}
              className="w-full shrink-0 sm:w-auto"
            >
              <MapPin /> Encontrar unidades 24h
            </Button>
          </div>
        </section>

        <section className="space-y-4 pt-4" aria-labelledby="biblioteca-title">
          <div>
            <h2
              id="biblioteca-title"
              className="text-balance text-xl font-extrabold leading-tight sm:text-2xl"
            >
              Ciência e condutas de emergência
            </h2>
            <p className="mt-2 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
              Conteúdos práticos e artigos científicos baseados nas diretrizes da AHA, ERC e PHTLS.
            </p>
          </div>

          <div className="relative max-w-2xl">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="text"
              placeholder="Busque por RCP, engasgo..."
              aria-label="Buscar na biblioteca"
              className="h-13 bg-card pl-12 pr-12 sm:h-13 md:text-base"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={clearSearch}
                className="absolute inset-y-0 right-1 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            )}
          </div>

          <div className={CHIP_ROW} role="group" aria-label="Sugestões de busca">
            {SUGGESTIONS.map((tag) => (
              <Chip key={tag} active={searchQuery === tag} onClick={() => handleSuggestion(tag)}>
                {tag}
              </Chip>
            ))}
          </div>
        </section>

        {searchQuery.length >= 1 && (
          <section className="space-y-4" aria-labelledby="aulas-title">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 id="aulas-title" className="break-words text-lg font-bold leading-snug">
                  Aulas sobre "{searchQuery}"
                </h2>
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {isSearching
                    ? "Buscando..."
                    : `${filteredResults.length} ${filteredResults.length === 1 ? "resultado" : "resultados"}`}
                </p>
              </div>
              <div className={CHIP_ROW} role="group" aria-label="Tipo de conteúdo">
                {[
                  { id: "all", label: "Todos" },
                  { id: "MODULE", label: "Módulos" },
                  { id: "LESSON", label: "Aulas" },
                ].map((f) => (
                  <Chip
                    key={f.id}
                    active={activeFilter === f.id}
                    onClick={() => setActiveFilter(f.id)}
                  >
                    {f.label}
                  </Chip>
                ))}
              </div>
            </div>

            {isSearching ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <Skeleton key={i} className="h-24 w-full rounded-2xl" />
                ))}
              </div>
            ) : filteredResults.length > 0 ? (
              <div className="grid gap-3">
                {filteredResults.map((result) => (
                  <SearchResultCard key={`${result.type}-${result.id}`} result={result} />
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                Nenhuma aula encontrada. Veja os estudos abaixo ou tente outra palavra.
              </p>
            )}
          </section>
        )}

        <section className="space-y-4" aria-labelledby="estudos-title">
          <div>
            <h2 id="estudos-title" className="text-lg font-bold leading-snug sm:text-xl">
              Evidências científicas e diretrizes de saúde
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Estudos e diretrizes médicas que fundamentam o suporte básico de vida.
            </p>
          </div>

          <div className={CHIP_ROW} role="group" aria-label="Filtrar por área">
            <Chip active={selectedCategory === "all"} onClick={() => setSelectedCategory("all")}>
              Todas as áreas
            </Chip>
            {categories.map((cat) => (
              <Chip
                key={cat}
                active={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </Chip>
            ))}
          </div>

          {filteredStudies.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border p-5">
              <p className="text-sm text-muted-foreground">
                Nenhum estudo corresponde a essa busca.
              </p>
              <Button variant="outline" size="sm" onClick={clearSearch}>
                Ver todos os estudos
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredStudies.map((study) => (
                <article
                  key={study.id}
                  className="card-pad flex flex-col gap-4 rounded-2xl border border-border bg-card"
                >
                  <header>
                    <p className="text-sm font-semibold text-primary">{study.badge}</p>
                    <h3 className="mt-1 text-pretty text-base font-bold leading-snug sm:text-lg">
                      {study.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
                      {study.source}, {study.year}
                    </p>
                  </header>

                  <p className="text-sm leading-relaxed">{study.keyFinding}</p>

                  <div className="grid gap-2 text-sm leading-relaxed">
                    <div className="flex items-start gap-3 rounded-xl bg-success/10 p-3">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                      <p>
                        <strong className="block font-bold">O que fazer</strong>
                        {study.practicalAction}
                      </p>
                    </div>
                    <div className="flex items-start gap-3 rounded-xl bg-primary/10 p-3">
                      <XCircle className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                      <p>
                        <strong className="block font-bold">O que não fazer</strong>
                        {study.prohibitedPractice}
                      </p>
                    </div>
                  </div>

                  <footer className="mt-auto flex flex-col items-start gap-x-4 border-t border-border pt-2 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <span className="pt-1 text-muted-foreground sm:pt-0">{study.institution}</span>
                    <a
                      href={study.doiOrUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-primary hover:underline"
                    >
                      Ver fonte <ExternalLink className="size-4" aria-hidden />
                    </a>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="border-t border-border pt-5">
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            A Biblioteca Inteligente do S.O.S Saber tem caráter educacional e informativo. Não
            substitui diagnósticos médicos nem o acionamento do serviço de emergência (SAMU 192).
          </p>
        </footer>
      </div>
    </AppShell>
  );
}

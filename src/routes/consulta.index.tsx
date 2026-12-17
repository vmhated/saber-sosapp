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
        content: "Biblioteca de primeiros socorros e emergência — S.O.S Saber",
      },
      {
        property: "og:description",
        content:
          "Protocolos de primeiros socorros, telefones de emergência 24h e resumo das diretrizes oficiais (AHA, ERC, CDC).",
      },
      { property: "og:url", content: "https://saber-sosapp.lovable.app/consulta" },
      { property: "og:site_name", content: "S.O.S Saber" },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:image", content: "https://saber-sosapp.lovable.app/images/sos-saber-share.png?v=2" },
      { property: "og:image:secure_url", content: "https://saber-sosapp.lovable.app/images/sos-saber-share.png?v=2" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Logomarca S.O.S Saber — Primeiros socorros na prática" },
      { name: "twitter:image", content: "https://saber-sosapp.lovable.app/images/sos-saber-share.png?v=2" },
      { name: "twitter:image:alt", content: "Logomarca S.O.S Saber — Primeiros socorros na prática" },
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
  /** Omitted for living web pages that carry no publication year. */
  year?: string;
  keyFinding: string;
  prohibitedPractice: string;
  practicalAction: string;
  /** Extra search words that do not appear in the visible text. */
  keywords?: string;
}

/**
 * Each card summarises an official guideline and links to that exact document. Only state what the
 * linked document says: no percentages or outcome claims that a reader cannot find there.
 */
const ACADEMIC_STUDIES: AcademicStudy[] = [
  {
    id: "aha-2025-cpr",
    category: "Parada Cardíaca",
    keywords: "rcp reanimação massagem cardíaca",
    title: "RCP em adultos: compressões de qualidade",
    source: "Circulation / American Heart Association (AHA)",
    institution: "American Heart Association (AHA)",
    doiOrUrl: "https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-basic-life-support",
    badge: "Diretriz AHA 2025",
    year: "2025",
    keyFinding:
      "A diretriz recomenda compressões de 100 a 120 por minuto, com 5 a 6 cm de profundidade, deixando o tórax voltar totalmente entre uma e outra e interrompendo o mínimo possível.",
    practicalAction:
      "Se a pessoa não responde e não respira normalmente, ligue para o SAMU (192), peça um DEA e comece as compressões no centro do peito.",
    prohibitedPractice:
      "Não pare as compressões para procurar pulso se você não é profissional de saúde, e não comprima devagar ou com pouca força.",
  },
  {
    id: "erc-aha-2025-choking",
    category: "Engasgos",
    keywords: "heimlich obstrução vias aéreas ovace",
    title: "Engasgo grave em adultos: golpes nas costas e compressões abdominais",
    source: "Resuscitation / European Resuscitation Council (ERC)",
    institution: "European Resuscitation Council (ERC) e AHA",
    doiOrUrl: "https://doi.org/10.1016/j.resuscitation.2025.110752",
    badge: "Diretrizes ERC e AHA 2025",
    year: "2025",
    keyFinding:
      "As diretrizes de 2025 do ERC e da AHA recomendam, para adultos com engasgo grave, ciclos de 5 golpes nas costas seguidos de 5 compressões abdominais (manobra de Heimlich), até o objeto sair ou a pessoa ficar inconsciente.",
    practicalAction:
      "Se a pessoa não consegue tossir, falar ou respirar, incline-a para a frente, dê 5 golpes entre as escápulas e depois 5 compressões abdominais. Em gestantes, ou se não conseguir abraçar a pessoa, faça compressões no peito. Depois, ela deve passar por avaliação médica.",
    prohibitedPractice:
      "Não faça varredura às cegas com os dedos na boca da vítima: isso pode empurrar o objeto mais para dentro.",
  },
  {
    id: "aha-redcross-2024-bleeding",
    category: "Hemorragias",
    keywords: "torniquete sangramento",
    title: "Sangramento com risco de vida: pressão direta e torniquete",
    source: "Circulation / AHA e Cruz Vermelha Americana",
    institution: "American Heart Association e American Red Cross",
    doiOrUrl: "https://cpr.heart.org/en/resuscitation-science/2024-first-aid-guidelines",
    badge: "Diretriz de Primeiros Socorros 2024",
    year: "2024",
    keyFinding:
      "Diante de um sangramento com risco de vida, a diretriz orienta aplicar pressão direta e firme e, se o local da ferida permitir, usar um torniquete ou tamponar a ferida.",
    practicalAction:
      "Pressione a ferida com força usando um pano limpo. Se o sangramento em braço ou perna não parar, coloque o torniquete de 5 a 7 cm acima da ferida, entre ela e o coração, aperte até o sangramento parar e anote o horário.",
    prohibitedPractice:
      "Não coloque o torniquete sobre uma articulação e não o afrouxe depois de aplicado: só a equipe de saúde deve retirá-lo.",
  },
  {
    id: "nhs-burns",
    category: "Queimaduras",
    keywords: "queimadura água fria",
    title: "Queimaduras: resfriar com água corrente",
    source: "NHS, Serviço Nacional de Saúde do Reino Unido",
    institution: "NHS (Reino Unido)",
    doiOrUrl: "https://www.nhs.uk/conditions/burns-and-scalds/treatment/",
    badge: "Orientação NHS",
    keyFinding:
      "A orientação é resfriar a queimadura com água corrente fria ou morna por 20 minutos, o quanto antes e de preferência nas primeiras 3 horas.",
    practicalAction:
      "Afaste a pessoa da fonte de calor, retire roupas e acessórios perto da queimadura que não estejam grudados na pele, resfrie com água corrente por 20 minutos e cubra com plástico filme, sem apertar.",
    prohibitedPractice:
      "Não use gelo, água gelada, manteiga, pasta de dente, óleos ou pomadas caseiras, e não estoure as bolhas.",
  },
  {
    id: "cdc-seizure",
    category: "Convulsões",
    keywords: "convulsão epilepsia crise",
    title: "Crise convulsiva: proteger e cronometrar",
    source: "Centers for Disease Control and Prevention (CDC)",
    institution: "CDC (Estados Unidos)",
    doiOrUrl: "https://www.cdc.gov/epilepsy/first-aid-for-seizures/index.html",
    badge: "Orientação CDC",
    keyFinding:
      "Ligue para o SAMU (192) se a crise durar mais de 5 minutos, se for a primeira crise da pessoa, se vier outra crise logo em seguida, se ela tiver dificuldade para respirar ou não acordar, se tiver se machucado ou se a crise acontecer na água.",
    practicalAction:
      "Deite a pessoa no chão, afaste objetos, coloque algo macio sob a cabeça, vire-a de lado e marque quanto tempo a crise dura.",
    prohibitedPractice:
      "Não segure a pessoa nem coloque nada na boca dela, como dedos ou colher. Não ofereça água ou comida até que ela esteja totalmente alerta.",
  },
  {
    id: "smr-2018-spine",
    category: "Traumas",
    keywords: "coluna pescoço cervical imobilização",
    title: "Suspeita de lesão na coluna: restringir o movimento",
    source: "Prehospital Emergency Care / ACS-COT, ACEP e NAEMSP",
    institution: "ACS-COT, ACEP e NAEMSP",
    doiOrUrl: "https://doi.org/10.1080/10903127.2018.1481476",
    badge: "Posição conjunta",
    year: "2018",
    keyFinding:
      "As entidades de trauma e emergência orientam restringir o movimento da coluna conforme critérios clínicos, em vez de imobilizar toda vítima de trauma por rotina.",
    practicalAction:
      "Peça para a pessoa não se mexer, mantenha a cabeça dela parada e alinhada com o corpo e espere a equipe do SAMU. Só mova a vítima se o local for perigoso.",
    prohibitedPractice:
      "Não puxe, gire ou dobre o pescoço, não sente nem levante a vítima e não improvise colar cervical.",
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
              Procure aulas da plataforma ou consulte o resumo das diretrizes oficiais.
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
              O que dizem as diretrizes
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Resumo das recomendações oficiais de primeiros socorros, com link para o documento original.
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
                      {study.year ? `${study.source}, ${study.year}` : study.source}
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

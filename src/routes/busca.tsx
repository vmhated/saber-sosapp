import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { globalSearch } from "@/lib/queries";
import { SearchResultCard } from "@/components/consulta/SearchResultCard";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/busca")({
  staticData: { sitemap: false },
  validateSearch: z.object({
    q: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Busca — S.O.S Saber" },
      { name: "description", content: "Busque conteúdos e aulas no S.O.S Saber." },
      { property: "og:title", content: "Busca — S.O.S Saber" },
      {
        property: "og:description",
        content: "Busque módulos, aulas e protocolos de primeiros socorros.",
      },
      { name: "robots", content: "noindex, follow" },
    ],
  }),
  component: GlobalSearchPage,
});

const SUGGESTIONS = ["RCP", "Engasgo", "Hemorragia", "Queimadura", "Convulsão", "Trauma"];

function GlobalSearchPage() {
  const { q } = Route.useSearch();
  const navigate = useNavigate();
  const [query, setQuery] = useState(q ?? "");

  useEffect(() => {
    setQuery(q ?? "");
  }, [q]);

  const handleChange = (value: string) => {
    setQuery(value);
    navigate({ to: "/busca", search: { q: value || undefined }, replace: true });
  };

  const { data: results, isLoading } = useQuery({
    queryKey: ["global-search", query],
    queryFn: () => globalSearch(query.trim()),
    enabled: query.trim().length >= 2,
  });

  return (
    <AppShell>
      <div className="stack-page mx-auto max-w-3xl">
        <div>
          <h1 className="mb-4 text-[length:var(--text-fluid-2xl)] font-extrabold leading-tight">O que você quer aprender?</h1>
          <div className="group relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
            <Input
              value={query}
              onChange={(e) => handleChange(e.target.value)}
              placeholder="RCP, Engasgos, Queimaduras..."
              aria-label="Buscar conteúdos de primeiros socorros"
              className="h-13 bg-card pl-12 pr-12 sm:h-13 md:text-base"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleChange("")}
                aria-label="Limpar busca"
                className="absolute inset-y-0 right-1 grid w-11 place-items-center text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {isLoading ? (
            Array(3)
              .fill(0)
              .map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)
          ) : results && results.length > 0 ? (
            results.map((r) => <SearchResultCard key={`${r.type}-${r.id}`} result={r} />)
          ) : query.trim().length >= 2 ? (
            <p className="rounded-2xl border border-dashed border-border p-5 text-muted-foreground">
              Nenhum resultado para "{query}". Tente uma palavra mais curta, como "RCP".
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Digite pelo menos 2 letras ou escolha um assunto:
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((term) => (
                  <Button key={term} variant="outline" size="sm" onClick={() => handleChange(term)}>
                    {term}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

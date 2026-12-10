import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { AppShell } from "@/components/AppShell";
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
      <div className="mx-auto py-4 sm:py-8 max-w-4xl">
        <div className="mb-10 text-center">
          <h1 className="text-3xl sm:text-4xl font-extrabold mb-4">O que você quer aprender?</h1>
          <div className="relative group max-w-2xl mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
            <Input
              value={query}
              onChange={(e) => handleChange(e.target.value)}
              placeholder="RCP, Engasgos, Queimaduras..."
              aria-label="Buscar conteúdos de primeiros socorros"
              className="h-14 pl-12 pr-12 text-base sm:text-lg rounded-2xl border-primary/10 shadow-premium"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleChange("")}
                aria-label="Limpar busca"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="size-5" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {isLoading ? (
            Array(3)
              .fill(0)
              .map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)
          ) : results && results.length > 0 ? (
            results.map((r) => <SearchResultCard key={`${r.type}-${r.id}`} result={r} />)
          ) : query.trim().length >= 2 ? (
            <div className="text-center py-12 text-muted-foreground">
              Nenhum resultado encontrado para "{query}"
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              Digite pelo menos 2 caracteres para começar a buscar.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { globalSearch } from "@/lib/queries";
import { SearchResultCard } from "@/components/consulta/SearchResultCard";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/busca")({
  head: () => ({
    meta: [
      { title: "Busca — S.O.S Saber" },
      { name: "description", content: "Busque conteúdos e aulas no S.O.S Saber." },
    ],
  }),
  component: GlobalSearchPage,
});

function GlobalSearchPage() {
  const [query, setQuery] = useState("");

  const { data: results, isLoading } = useQuery({
    queryKey: ["global-search", query],
    queryFn: () => globalSearch(query),
    enabled: query.length >= 2,
  });

  return (
    <div className="container mx-auto py-12 px-4 max-w-4xl">
      <div className="mb-12 text-center">
        <h1 className="text-4xl font-extrabold mb-4">O que você quer aprender?</h1>
        <div className="relative group max-w-2xl mx-auto">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="RCP, Engasgos, Queimaduras..."
            className="h-14 pl-12 text-lg rounded-2xl border-primary/10 shadow-premium"
          />
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)
        ) : results && results.length > 0 ? (
          results.map((r) => <SearchResultCard key={`${r.type}-${r.id}`} result={r} />)
        ) : query.length >= 2 ? (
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
  );
}

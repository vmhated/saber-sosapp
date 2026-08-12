import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/AppShell";

export const Route = createFileRoute("/consulta/")({
  head: () => ({
    meta: [
      { title: "Consulta rápida — S.O.S Saber" },
      { name: "description", content: "Resumos objetivos de emergências para consulta imediata: engasgo, parada cardíaca, queimaduras e mais." },
      { property: "og:title", content: "Consulta rápida — S.O.S Saber" },
      { property: "og:description", content: "Resumos objetivos de emergências para consulta imediata." },
    ],
  }),
  component: () => (
    <AppShell>
      <PageHeader title="Consulta rápida" description="Guias de emergência em construção." />
    </AppShell>
  ),
});

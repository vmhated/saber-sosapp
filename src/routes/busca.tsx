import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { AppShell, PageHeader } from "@/components/AppShell";

export const Route = createFileRoute("/busca")({
  validateSearch: z.object({ q: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Busca — S.O.S Saber" },
      { name: "description", content: "Busque aulas, módulos e guias de emergência na plataforma S.O.S Saber." },
      { property: "og:title", content: "Busca — S.O.S Saber" },
      { property: "og:description", content: "Busque aulas, módulos e guias de emergência." },
    ],
  }),
  component: () => (
    <AppShell>
      <PageHeader title="Busca" description="A busca global está sendo preparada." />
    </AppShell>
  ),
});

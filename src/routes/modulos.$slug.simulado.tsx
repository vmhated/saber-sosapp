import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/AppShell";

export const Route = createFileRoute("/modulos/$slug/simulado")({
  head: () => ({
    meta: [
      { title: "Simulado do módulo — S.O.S Saber" },
      { name: "description", content: "Simulado final do módulo: acerte 85% para liberar o próximo módulo da trilha." },
      { property: "og:title", content: "Simulado do módulo — S.O.S Saber" },
      { property: "og:description", content: "Acerte 85% para liberar o próximo módulo." },
    ],
  }),
  component: () => (
    <AppShell>
      <PageHeader title="Simulado final" description="O simulado deste módulo está sendo preparado." />
    </AppShell>
  ),
});

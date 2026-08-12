import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/progresso")({
  head: () => ({
    meta: [
      { title: "Meu progresso — S.O.S Saber" },
      { name: "description", content: "Acompanhe aulas concluídas, tempo de estudo e desempenho nos simulados." },
      { property: "og:title", content: "Meu progresso — S.O.S Saber" },
      { property: "og:description", content: "Acompanhe seu desempenho na formação em primeiros socorros." },
    ],
  }),
  component: () => <PageHeader title="Meu progresso" description="Estatísticas detalhadas em construção." />,
});

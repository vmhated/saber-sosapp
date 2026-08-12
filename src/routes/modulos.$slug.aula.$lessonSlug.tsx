import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/AppShell";

export const Route = createFileRoute("/modulos/$slug/aula/$lessonSlug")({
  head: () => ({
    meta: [
      { title: "Aula — S.O.S Saber" },
      { name: "description", content: "Conteúdo da aula de primeiros socorros com vídeo, texto e materiais de apoio." },
      { property: "og:title", content: "Aula — S.O.S Saber" },
      { property: "og:description", content: "Conteúdo da aula de primeiros socorros." },
    ],
  }),
  component: () => {
    const { lessonSlug } = Route.useParams();
    return (
      <AppShell>
        <PageHeader title="Aula" description={`Conteúdo da aula "${lessonSlug}" em construção.`} />
      </AppShell>
    );
  },
});

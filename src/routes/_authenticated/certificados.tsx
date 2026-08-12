import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/certificados")({
  head: () => ({
    meta: [
      { title: "Certificados — S.O.S Saber" },
      { name: "description", content: "Veja e emita os certificados dos módulos concluídos em primeiros socorros." },
      { property: "og:title", content: "Certificados — S.O.S Saber" },
      { property: "og:description", content: "Certificados dos módulos concluídos." },
    ],
  }),
  component: () => <PageHeader title="Certificados" description="Emissão de certificados em construção." />,
});

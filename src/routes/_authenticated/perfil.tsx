import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({
    meta: [
      { title: "Perfil — S.O.S Saber" },
      { name: "description", content: "Gerencie seus dados de conta e preferências na plataforma S.O.S Saber." },
      { property: "og:title", content: "Perfil — S.O.S Saber" },
      { property: "og:description", content: "Gerencie seus dados e preferências." },
    ],
  }),
  component: () => <PageHeader title="Perfil" description="Configurações de conta em construção." />,
});

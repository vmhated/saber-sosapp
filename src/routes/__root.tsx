import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { themeBootScript } from "@/hooks/use-theme";
import { PwaProvider } from "@/components/pwa/PwaManager";
import { CelebrationHost } from "@/components/celebrations/CelebrationHost";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-extrabold tracking-tight text-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          O conteúdo que você procura não existe ou foi movido.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const message = error instanceof Error ? error.message : String(error);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Algo deu errado</h1>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>
        <button
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-6 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Tentar novamente
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#E53935" },
      { title: "S.O.S Saber — Plataforma de primeiros socorros" },
      {
        name: "description",
        content:
          "Aprenda primeiros socorros com módulos progressivos, simulados, consulta rápida de emergências e certificados.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "S.O.S Saber" },
      { property: "og:locale", content: "pt_BR" },
      { name: "application-name", content: "S.O.S Saber" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Saber S.O.S" },
    ],
    links: [
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", sizes: "64x64", href: "/favicon.png?v=logo-mark-1" },
      { rel: "icon", type: "image/svg+xml", sizes: "any", href: "/favicon.svg?v=logo-mark-1" },
      { rel: "apple-touch-icon", href: "/logo.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        // crossOrigin permite ler as regras @font-face, necessário para embutir as fontes no PDF.
        crossOrigin: "anonymous",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,700&family=Bricolage+Grotesque:opsz,wght@12..96,600..700&family=Inter:wght@400;500;600;700&display=swap",
      },
    ],
    scripts: [
      { children: themeBootScript },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": "https://saber-sosapp.lovable.app/#organization",
              name: "S.O.S Saber",
              url: "https://saber-sosapp.lovable.app/",
              logo: "https://saber-sosapp.lovable.app/favicon.svg",
            },
            {
              "@type": "WebSite",
              "@id": "https://saber-sosapp.lovable.app/#website",
              name: "S.O.S Saber",
              alternateName: ["SOS Saber", "Saber S.O.S"],
              url: "https://saber-sosapp.lovable.app/",
              inLanguage: "pt-BR",
              description: "Plataforma de ensino de primeiros socorros com vídeos, atividades, simulados e certificados.",
              publisher: { "@id": "https://saber-sosapp.lovable.app/#organization" },
            },
          ],
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function AuthBridge() {
  const router = useRouter();
  const qc = useQueryClient();
  const lastUserId = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) lastUserId.current = data.session?.user?.id ?? null;
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      const nextUserId = session?.user?.id ?? null;
      const changed = lastUserId.current !== nextUserId;
      lastUserId.current = nextUserId;
      if (event === "SIGNED_OUT") {
        qc.clear();
        router.invalidate();
        return;
      }
      if (event === "SIGNED_IN" && !changed) return;
      router.invalidate();
      qc.invalidateQueries();
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router, qc]);
  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <PwaProvider>
          <AuthBridge />
          <Outlet />
          <Toaster position="top-center" closeButton richColors />
          <CelebrationHost />
        </PwaProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}

// Service Worker para Saber S.O.S - PWA & Offline Support
const CACHE_NAME = "saber-sos-v2";
const STATIC_ASSETS = [
  "/",
  "/manifest.webmanifest",
  "/favicon.png",
  "/logo.png",
  "/logo_no_bg.png",
  "/consulta",
];

// 1. Instalação: Pré-cache dos ativos essenciais do App Shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        console.log("[ServiceWorker] Pré-cacheando ativos essenciais");
        return cache.addAll(STATIC_ASSETS).catch((err) => {
          console.warn("[ServiceWorker] Alguns ativos estáticos falharam no pré-cache:", err);
        });
      })
      .then(() => self.skipWaiting()),
  );
});

// 2. Ativação: Limpeza de caches antigos
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log("[ServiceWorker] Removendo cache antigo:", cacheName);
              return caches.delete(cacheName);
            }
          }),
        );
      })
      .then(() => self.clients.claim()),
  );
});

// 3. Interceptação de Requisições (Fetch)
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignorar requisições não-GET e extensões de desenvolvimento/browser extensions
  if (request.method !== "GET" || url.protocol === "chrome-extension:") {
    return;
  }

  // Requisições para Supabase API e Auth: sempre tentar a rede (Network Only com fallback gracioso)
  if (url.hostname.includes("supabase.co")) {
    event.respondWith(
      fetch(request).catch(() => {
        return new Response(
          JSON.stringify({
            error:
              "Você está offline. Conecte-se à internet para atualizar os dados em tempo real.",
          }),
          { status: 503, headers: { "Content-Type": "application/json" } },
        );
      }),
    );
    return;
  }

  // Páginas HTML: Network First, para que o usuário receba sempre a versão publicada mais recente.
  // O cache só é usado quando não há conexão.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            networkResponse.type === "basic"
          ) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseToCache));
          }
          return networkResponse;
        })
        .catch(async () => {
          // Offline: a própria página em cache, senão a inicial ou a Central S.O.S pré-cacheadas.
          return (
            (await caches.match(request)) ||
            (await caches.match("/")) ||
            (await caches.match("/consulta")) ||
            Response.error()
          );
        }),
    );
    return;
  }

  // Scripts, estilos e imagens: Stale-While-Revalidate com fallback do cache quando offline
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            networkResponse.type === "basic"
          ) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // Se falhar por estar offline, retorna o cache se existir
          return cachedResponse || Response.error();
        });

      // Retorna o cache imediatamente se disponível enquanto atualiza em segundo plano, ou espera a rede se não houver cache
      return cachedResponse || fetchPromise;
    }),
  );
});

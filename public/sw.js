const CACHE_VERSION = "joao-barbershop-v5";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const BASE_PATH = self.location.pathname.replace(/\/sw\.js$/, "");
const OFFLINE_URL = `${BASE_PATH}/offline`;
const IS_LOCALHOST =
  self.location.hostname === "localhost" || self.location.hostname === "127.0.0.1";

const PRECACHE_ASSETS = [
  OFFLINE_URL,
  `${BASE_PATH}/logo.png`,
  `${BASE_PATH}/manifest.json`,
  `${BASE_PATH}/icons/icon-192x192.png`,
  `${BASE_PATH}/icons/icon-512x512.png`,
  `${BASE_PATH}/icons/apple-touch-icon.png`,
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => !key.startsWith(CACHE_VERSION))
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API sempre network-only para dados de agenda em tempo real
  if (url.pathname.startsWith(`${BASE_PATH}/api/`)) {
    return;
  }

  // Em localhost (next dev), nunca faz cache de chunks JS/CSS nem de HTML
  // para evitar bundles antigos causando erro de hidratação no React
  if (IS_LOCALHOST) {
    if (request.mode === "navigate") {
      event.respondWith(
        fetch(request).catch(async () => {
          const offline = await caches.match(OFFLINE_URL);
          return offline || new Response("Sem conexão com a internet.", { status: 503 });
        })
      );
    }
    return;
  }

  // Produção — Navegações HTML: Network-First com fallback para /offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && !url.pathname.startsWith(`${BASE_PATH}/admin`)) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const offline = await caches.match(OFFLINE_URL);
          return offline || new Response("Sem conexão com a internet.", { status: 503 });
        })
    );
    return;
  }

  // Produção — Assets estáticos: Stale-While-Revalidate
  if (
    url.pathname.startsWith(`${BASE_PATH}/_next/static/`) ||
    url.pathname.startsWith(`${BASE_PATH}/icons/`) ||
    url.pathname === `${BASE_PATH}/logo.png` ||
    url.pathname === `${BASE_PATH}/manifest.json`
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkPromise = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkPromise;
      })
    );
  }
});

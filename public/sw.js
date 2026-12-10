/* Public content only. Never cache sessions, account APIs or write requests. */
importScripts("/sw-build.js");
const VERSION = self.BUENBOCADO_BUILD;
const SHELL = `buenbocado-shell-${VERSION}`;
const PAGES = `buenbocado-pages-${VERSION}`;
const ASSETS = `buenbocado-assets-${VERSION}`;
const DATA = `buenbocado-data-${VERSION}`;
const OWN_CACHES = [SHELL, PAGES, ASSETS, DATA];
// /recomendar is a static form shell; personal drafts live only in IndexedDB.
const SHELL_URLS = [
  "/",
  "/offline",
  "/recomendar",
  "/guardados",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/favicon.ico",
];
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      await cache.addAll(SHELL_URLS);
      for (const path of ["/", "/offline", "/recomendar", "/guardados"]) {
        const response = await cache.match(path);
        await cacheDocumentAssets(response);
      }
    })(),
  );
  // New versions wait for open tabs to close, avoiding mismatched Next.js chunks.
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) => key.startsWith("buenbocado-") && !OWN_CACHES.includes(key),
          )
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

function cacheable(response) {
  return (
    response.ok &&
    response.type !== "opaque" &&
    !/private|no-store/i.test(response.headers.get("cache-control") || "")
  );
}
function publicDocument(response) {
  return (
    response.ok &&
    response.headers.get("X-BuenBocado-Public") === "1" &&
    (response.headers.get("content-type") || "").includes("text/html")
  );
}
async function cacheDocumentAssets(response) {
  const html = await response.clone().text();
  const scriptPaths = [
    ...new Set(html.match(/\/_next\/static\/[^\s"'<>\\]+\.(?:js|css)/g) || []),
  ];
  await Promise.all(
    scriptPaths.map(async (path) => {
      try {
        const asset = await fetch(path);
        // Build-specific JS and CSS belong to the shell. They must not expire
        // or be evicted when the photograph cache fills up.
        if (cacheable(asset)) await (await caches.open(SHELL)).put(path, asset);
      } catch {
        /* A missing optional asset must not prevent offline installation. */
      }
    }),
  );

  const imagePaths = [
    ...new Set(
      [...html.matchAll(/\bsrc="([^"]+)"/g)]
        .map((match) => match[1].replaceAll("&amp;", "&"))
        .filter((value) => {
          try {
            const url = new URL(value, self.location.origin);
            return url.origin === self.location.origin && isStaticAsset(url.pathname);
          } catch {
            return false;
          }
        }),
    ),
  ];
  await Promise.all(
    imagePaths.map(async (path) => {
      try {
        const asset = await fetch(path);
        if (cacheable(asset)) await remember(ASSETS, path, asset, 100);
      } catch {
        /* A missing photo does not prevent the rest of the page from caching. */
      }
    }),
  );
}
async function cachePage(url, assets = []) {
  const parsed = new URL(url, self.location.origin);
  if (parsed.origin !== self.location.origin || !publicPage(parsed.pathname))
    return;
  const response = await fetch(parsed.href, {
    headers: { Accept: "text/html" },
  });
  if (!publicDocument(response)) return;
  await remember(PAGES, parsed.href, response.clone(), 24);
  await cacheDocumentAssets(response);
  await Promise.all(
    assets.map(async (value) => {
      const assetUrl = new URL(value, self.location.origin);
      if (
        assetUrl.origin !== self.location.origin ||
        !isStaticAsset(assetUrl.pathname)
      )
        return;
      const asset = await fetch(assetUrl.href);
      if (cacheable(asset)) await remember(ASSETS, assetUrl.href, asset, 100);
    }),
  );
}
function isStaticAsset(path) {
  return (
    path.startsWith("/_next/static/") ||
    path === "/favicon.ico" ||
    path === "/_next/image" ||
    path.startsWith("/images/") ||
    path.startsWith("/icons/")
  );
}
self.addEventListener("message", (event) => {
  if (event.data?.type === "CACHE_PUBLIC_PAGE")
    event.waitUntil(
      cachePage(event.data.url, event.data.assets).catch(() => {}),
    );
});
async function remember(name, request, response, limit) {
  try {
    const cache = await caches.open(name);
    await cache.put(request, response);
    const keys = await cache.keys();
    await Promise.all(
      keys
        .slice(0, Math.max(0, keys.length - limit))
        .map((key) => cache.delete(key)),
    );
  } catch {
    /* Storage failure must not break a successful network response. */
  }
}
async function stored(name, request, ignoreVary = false) {
  const cache = await caches.open(name);
  const response = await cache.match(request, { ignoreVary });
  if (!response) return null;
  const date = Date.parse(response.headers.get("date"));
  if (Number.isFinite(date) && Date.now() - date > MAX_AGE) {
    await cache.delete(request);
    return null;
  }
  return response;
}
function publicPage(path) {
  return (
    path === "/" ||
    path === "/explorar" ||
    path === "/offline" ||
    path === "/recomendar" ||
    path === "/guardados" ||
    path.startsWith("/lugares/")
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // Never serve production-cached Next.js chunks to local development servers.
  // This prevents stale client bundles from hydrating newer dev HTML.
  if (
    ["localhost", "127.0.0.1", "::1"].includes(self.location.hostname) &&
    self.BUENBOCADO_LOCAL_PWA !== true
  ) {
    event.respondWith(fetch(request));
    return;
  }
  // RSC requests have their own transport; never mix them with cached HTML.
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc"))
    return;

  if (url.pathname === "/api/lugares") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (cacheable(response))
            event.waitUntil(remember(DATA, request, response.clone(), 20));
          if (response.status >= 500)
            return (await stored(DATA, request)) || response;
          return response;
        } catch {
          return (
            (await stored(DATA, request)) ||
            Response.json(
              { error: "Sin conexión y sin contenido guardado." },
              { status: 503 },
            )
          );
        }
      })(),
    );
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (publicPage(url.pathname) && publicDocument(response))
            event.waitUntil(remember(PAGES, request, response.clone(), 24));
          if (response.status < 500) return response;
        } catch {
          /* Fall back to a public document or the offline shell. */
        }
        if (publicPage(url.pathname)) {
          const hit =
            (await stored(PAGES, request)) ||
            (await (await caches.open(SHELL)).match(request));
          if (hit) return hit;
        }
        return (
          (await (await caches.open(SHELL)).match("/offline")) ||
          new Response("Sin conexión", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          })
        );
      })(),
    );
    return;
  }
  const staticAsset = isStaticAsset(url.pathname);
  if (staticAsset) {
    event.respondWith(
      (async () => {
        const hit =
          (await (await caches.open(SHELL)).match(request)) ||
          (await stored(ASSETS, request));
        if (hit) return hit;
        try {
          const response = await fetch(request);
          if (cacheable(response))
            event.waitUntil(remember(ASSETS, request, response.clone(), 100));
          return response;
        } catch {
          // Next image optimization varies by Accept. A cached format of the
          // same public image can still be displayed if its request headers differ.
          if (url.pathname === "/_next/image") {
            const alternative = await stored(ASSETS, request, true);
            if (alternative) return alternative;
          }
          return new Response("Recurso no disponible sin conexión", {
            status: 503,
          });
        }
      })(),
    );
  }
});

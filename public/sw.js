const CACHE_NAME = "pwc-app-cache-v1";
const PRECACHE_ASSETS = [
  "/",
  "/Final-logo.svg",
  "/manifest.webmanifest",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
];

const STATIC_EXT_REGEX =
  /\.(?:html|js|mjs|css|png|jpg|jpeg|webp|svg|ico|woff2?|json|webmanifest)$/i;

function buildOfflineHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Offline | Prime Wealth Care</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background-color: #F4F8FB;
      color: #173F5F;
    }
    .card {
      width: 100%;
      max-width: 420px;
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      padding: 32px 24px;
      text-align: center;
      box-shadow: 0 10px 30px rgba(23, 63, 95, 0.08);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 56px;
      height: 56px;
      border-radius: 14px;
      background: #DDF2EC;
      color: #176B64;
      font-weight: 700;
      font-size: 22px;
      margin-bottom: 16px;
    }
    h1 {
      font-size: 20px;
      font-weight: 700;
      color: #173F5F;
      margin-bottom: 8px;
    }
    p {
      font-size: 14px;
      line-height: 1.5;
      color: #64748B;
      margin-bottom: 24px;
    }
    button {
      width: 100%;
      height: 44px;
      border: none;
      border-radius: 8px;
      background: #205F99;
      color: #FFFFFF;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    button:hover { background: #174875; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">P</div>
    <h1>You are offline</h1>
    <p>Unable to reach Prime Wealth Care servers. Please check your internet connection and retry.</p>
    <button type="button" onclick="window.location.reload()">Retry Connection</button>
  </div>
</body>
</html>`;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(PRECACHE_ASSETS.map((asset) => cache.add(asset)))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Only handle same-origin HTTP/HTTPS requests
  if (url.origin !== self.location.origin) return;
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // Bypass API routes, Next.js dev/HMR endpoints, and media streams
  const path = url.pathname;
  if (
    path.startsWith("/api") ||
    path.startsWith("/v1") ||
    path.startsWith("/_next/webpack-hmr") ||
    path.startsWith("/__nextjs") ||
    path.startsWith("/videos/")
  ) {
    return;
  }

  const isNavigation = request.mode === "navigate";
  const isCacheableAsset =
    isNavigation ||
    path.startsWith("/_next/static/") ||
    STATIC_EXT_REGEX.test(path);

  if (!isCacheableAsset) return;

  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseClone).catch(() => {});
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
          return cachedResponse;
        }
        if (isNavigation) {
          return new Response(buildOfflineHtml(), {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        }
        return new Response("", { status: 503, statusText: "Offline" });
      })
  );
});

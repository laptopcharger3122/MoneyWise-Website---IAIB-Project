const CACHE_NAME = 'moneywise-v1';

function getPrecacheUrls() {
  const scope = self.registration.scope;
  return [
    new URL('./', scope).href,
    new URL('./index.html', scope).href,
    new URL('./manifest.webmanifest', scope).href,
    new URL('./icon.svg', scope).href,
    new URL('./icon-maskable.svg', scope).href,
  ];
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(getPrecacheUrls()))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) =>
            key !== CACHE_NAME ? caches.delete(key) : Promise.resolve(false)
          )
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') {
    return;
  }

  let requestUrl;
  try {
    requestUrl = new URL(request.url);
  } catch {
    return;
  }

  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  if (requestUrl.pathname.endsWith('/sw.js')) {
    return;
  }

  const scope = self.registration.scope;
  const rootUrl = new URL('./', scope).href;
  const indexUrl = new URL('./index.html', scope).href;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) {
        return cached;
      }

      try {
        const networkResponse = await fetch(request);
        if (
          networkResponse &&
          networkResponse.ok &&
          (networkResponse.type === 'basic' || networkResponse.type === 'default')
        ) {
          cache.put(request, networkResponse.clone()).catch(() => {});
        }
        return networkResponse;
      } catch {
        if (request.mode === 'navigate') {
          const fallback =
            (await cache.match(indexUrl)) ||
            (await cache.match(rootUrl)) ||
            (await caches.match(indexUrl)) ||
            (await caches.match(rootUrl));
          if (fallback) {
            return fallback;
          }
        }
        return Response.error();
      }
    })
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'CACHE_URLS' || !Array.isArray(data.urls)) {
    return;
  }

  const scope = self.registration.scope;

  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        const uniqueUrls = Array.from(
          new Set(
            data.urls
              .filter((raw) => typeof raw === 'string' && raw.length > 0)
              .map((raw) => {
                try {
                  return new URL(raw, scope);
                } catch {
                  return null;
                }
              })
              .filter(
                (parsed) =>
                  parsed !== null &&
                  parsed.origin === self.location.origin &&
                  (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
                  !parsed.pathname.endsWith('/sw.js')
              )
              .map((parsed) => parsed.href)
          )
        );

        await Promise.allSettled(
          uniqueUrls.map(async (targetUrl) => {
            const existing = await cache.match(targetUrl);
            if (existing) {
              return;
            }
            const response = await fetch(targetUrl);
            if (response && response.ok) {
              await cache.put(targetUrl, response.clone());
            }
          })
        );
      })
      .then(async () => {
        const message = { type: 'CACHE_URLS_DONE' };
        if (event.source && typeof event.source.postMessage === 'function') {
          event.source.postMessage(message);
          return;
        }
        const clients = await self.clients.matchAll({
          includeUncontrolled: true,
        });
        clients.forEach((client) => client.postMessage(message));
      })
      .catch(() => {})
  );
});

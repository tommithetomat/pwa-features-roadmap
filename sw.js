importScripts('js/db.js');

const CACHE_VERSION = 'v2';
const CACHE_NAME = `pwa-roadmap-${CACHE_VERSION}`;

const APP_SHELL = [
  './',
  './index.html',
  './offline.html',
  './css/main.css',
  './js/app.js',
  './js/db.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './data/articles.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      );
      if (self.registration.navigationPreload) {
        await self.registration.navigationPreload.enable();
      }

      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith('http')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const preload = await event.preloadResponse;
          if (preload) return preload;
          return await fetch(request);
        } catch {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match('./index.html')) || cache.match('./offline.html');
        }
      })()
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => cached);
    })
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};

  if (data.type === 'SHOW_NOTIFICATION') {
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
    });
  }

  if (data.type === 'FLUSH_OUTBOX') {
    event.waitUntil(flushOutbox());
  }
});

self.addEventListener('push', (event) => {
  let payload = { title: 'PWA Roadmap', body: 'есть новое уведомление' };
  try {
    if (event.data) payload = event.data.json();
  } catch {
    /* тела у пуша нет или оно не JSON — оставляем заглушку payload */
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clients) => {
      for (const c of clients) if ('focus' in c) return c.focus();
      return self.clients.openWindow('./');
    })
  );
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-outbox') {
    event.waitUntil(flushOutbox());
  }
});

async function flushOutbox() {
  const items = await self.outboxDB.getOutbox();
  if (!items.length) return;

  for (const item of items) {
    try {
      await new Promise((r) => setTimeout(r, 200));
      await self.outboxDB.removeFromOutbox(item.id);
      await sendLog(`отправлено из очереди: "${item.text}"`);
    } catch (err) {
      await sendLog(`не удалось отправить "${item.text}", повторим позже`);
      throw err;
    }
  }
}

async function sendLog(message) {
  const clients = await self.clients.matchAll();
  clients.forEach((c) => c.postMessage({ type: 'LOG', message }));
}

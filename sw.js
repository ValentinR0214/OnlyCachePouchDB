const CACHE_NAME = 'gestor-tareas-shell-v2';
const APP_SHELL = [
  './', 
  'index.html',
  'pages/offline.html',
  'main.js',
  'scripts/app.js',
  'manifest.json',
  'images/icons/halcones192.png',
  'images/icons/halcones512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
      .catch(err => console.error('[SW] precache error:', err))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const reqUrl = new URL(event.request.url);
  const pathname = reqUrl.pathname === '/' ? '/' : reqUrl.pathname;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).then(response => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        return response;
      }).catch(() => {
        return caches.match(event.request).then(r => r || caches.match('pages/offline.html'));
      })
    );
    return;
  }

  const isAppShell = APP_SHELL.includes(pathname);
  if (isAppShell) {
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) return cached;
        return fetch(event.request).catch(() => new Response('Recurso no disponible en cache (Cache Only)', { status: 504 }));
      })
    );
    return;
  }

  event.respondWith(
    fetch(event.request).then(resp => {
      const rclone = resp.clone();
      caches.open(CACHE_NAME).then(cache => {
        if (rclone && rclone.status === 200) cache.put(event.request, rclone);
      });
      return resp;
    }).catch(() => caches.match(event.request))
  );
});

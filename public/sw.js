/* BriefReady service worker — offline app shell + web-push alerts (brief signed, answers changed, deadline risk).
 * Versioned assets (?v=) are immutable: cache-first. Pages: network-first, cached copy when offline.
 * The API, other sites and anything that is not a GET are never cached. */
const CACHE = 'briefready-v39';
const SHELL = ['./', 'index.html', 'console.html', 'signin.html', 'guide.html', 'client.html', 'market.html', 'profile.html', 'privacy.html', 'terms.html', 'refund.html', 'ai.html', 'security.html', 'status.html', 'manifest.webmanifest', 'assets/icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('briefready-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  if (u.search.includes('v=')) { e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; }))); return; }
  e.respondWith(fetch(r).then(res => { if (res.ok && (r.mode === 'navigate' || /\.(html|webmanifest|png|svg|json)$/.test(u.pathname))) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: r.mode === 'navigate' }).then(hit => hit || (r.mode === 'navigate' ? caches.match('console.html') : Response.error()))));
});
self.addEventListener('push', e => {
  let d = { title: 'BriefReady', body: 'Update' }; try { d = e.data.json(); } catch (x) { try { d.body = e.data.text(); } catch (y) {} }
  e.waitUntil(self.registration.showNotification(d.title || 'BriefReady', { body: d.body || '', icon: 'assets/icons/icon-192.png', badge: 'assets/icons/icon-192.png', tag: 'briefready', data: { url: d.url || 'console.html' } }));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.openWindow(e.notification.data && e.notification.data.url || '/')); });

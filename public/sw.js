/* BriefReady service worker — shows web-push alerts (brief signed, answers changed, deadline risk). */
self.addEventListener('push', e => {
  let d = { title: 'BriefReady', body: 'Update' }; try { d = e.data.json(); } catch (x) { try { d.body = e.data.text(); } catch (y) {} }
  e.waitUntil(self.registration.showNotification(d.title || 'BriefReady', { body: d.body || '', icon: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 64 64%22%3E%3Cpath d=%22M36 12 22 36h10l-4 16 16-26H34z%22 fill=%22%2322e5ff%22/%3E%3C/svg%3E', tag: 'briefready', data: { url: 'console.html' } }));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.openWindow(e.notification.data && e.notification.data.url || '/')); });

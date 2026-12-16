self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));

self.addEventListener('notificationclick', event => {
  const word = event.notification.data?.word;
  event.notification.close();
  if (typeof word !== 'string') return;
  event.waitUntil((async () => {
    const home = new URL('../', self.registration.scope);
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows.find(client => {
      const url = new URL(client.url);
      return url.origin === home.origin && url.pathname === home.pathname;
    });
    if (existing) {
      existing.postMessage({ type: 'vocabulary-reminder', word });
      await existing.focus();
      return;
    }
    home.hash = 'review-word=' + encodeURIComponent(word);
    await self.clients.openWindow(home.href);
  })());
});

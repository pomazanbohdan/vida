// Retire the worker installed by the former PWA at this same scope.
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (/^vida-[a-f0-9]{10}$/.test(name)) await caches.delete(name);
  }
  await self.registration.unregister();
  for (const client of await self.clients.matchAll({ type: "window" })) {
    if (client.url.startsWith(self.registration.scope)) await client.navigate(client.url);
  }
})()));

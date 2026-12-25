// files and version are generated from the production output.
const prefix = 'direction-' + self.registration.scope + '-'
const name = prefix + version
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(name)
      .then((cache) =>
        cache.addAll(
          files.map((f) => new Request(new URL(f, self.registration.scope), { cache: 'reload' })),
        ),
      ),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== name) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  const path =
    req.mode === 'navigate' ? 'index.html' : req.url.slice(self.registration.scope.length)
  if (!files.includes(path)) return
  event.respondWith(
    caches.open(name).then(async (cache) => (await cache.match(path)) || fetch(req)),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window' })
      .then(
        (list) =>
          list.find((client) => client.url.startsWith(self.registration.scope))?.focus() ??
          self.clients.openWindow(self.registration.scope),
      ),
  )
})

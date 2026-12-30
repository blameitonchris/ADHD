const files=["assets/Insights-DSlLrfg9.js","assets/Learn-XwoRLGPB.js","assets/Support-DafxlDVw.js","assets/allura-latin-400-normal-4sUZKTf1.woff2","assets/dm-sans-latin-wght-normal-Xz1IZZA0.woff2","assets/index-DD5axHXB.js","assets/index-DDuY8x23.css","assets/lora-latin-wght-normal-BiLcIKcI.woff2","assets/pinyon-script-latin-400-normal-HCoaxbyT.woff2","compass.svg","garden.webp","icon-192.png","icon-512.png","index.html","manifest.webmanifest","rooms.webp","third-party-licenses.txt","valley.webp"], version="8a5f0716ed1ebfcc";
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

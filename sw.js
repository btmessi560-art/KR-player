const root = self.registration.scope
const prefix = 'mashhad:' + root + ':'
const version = prefix + '1'
const home = new URL('index.html', root).href
const files = ['index.html','manifest.webmanifest','night.jpg','icon-180.png','icon-192.png','icon-512.png'].map(name => new URL(name,root).href)
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version)
    await cache.addAll(files.map(url => new Request(url, {cache:'reload'})))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  url.search = ''
  const key = url.href === root ? home : url.href
  if (!files.includes(key)) return
  const saved = caches.open(version).then(cache => cache.match(key))
  const fresh = fetch(req).then(async response => {
    if (!response.ok || response.redirected) return (await saved) || response
    const copy = response.clone()
    try { await (await caches.open(version)).put(key,copy) } catch {}
    return response
  }).catch(async () => (await saved) || Response.error())
  event.waitUntil(fresh.then(() => undefined))
  event.respondWith((async () => {
    const cached = await saved
    if (!cached) return fresh
    if (key !== home) return cached
    return Promise.race([fresh, new Promise(resolve => setTimeout(() => resolve(cached),1500))])
  })())
})

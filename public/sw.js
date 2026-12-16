/* Service Worker do PWA — cache apenas para assets estáticos.
   Rotas de navegação (/aluno, /app, /) nunca usam cache HTML obsoleto. */
const CACHE = 'sistema-academia-v6'

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      await self.clients.claim()
    })()
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // Nunca intercepta navegações nem as rotas /aluno e /app — evita resposta
  // em cache obsoleta ou redirecionamento indevido para "/".
  if (
    req.mode === 'navigate' ||
    req.destination === 'document' ||
    url.pathname === '/aluno' ||
    url.pathname.startsWith('/aluno/') ||
    url.pathname === '/app' ||
    url.pathname.startsWith('/app/')
  ) {
    return
  }

  event.respondWith(
    (async () => {
      try {
        const fresh = await fetch(req)
        if (fresh.ok && !fresh.redirected && fresh.type === 'basic') {
          const copy = fresh.clone()
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {})
        }
        return fresh
      } catch {
        const cached = await caches.match(req)
        if (cached) return cached
        return new Response('Offline', { status: 503, statusText: 'Service Unavailable' })
      }
    })()
  )
})

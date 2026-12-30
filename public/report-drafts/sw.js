// Keeps the files of this page on the device, so the page itself opens without a connection.
const FILES = 'report-drafts-files'
const SWITCH = 'report-drafts-switch'
const CUT_MARK = 'connection-is-cut'
const PAGE = ['./', 'app.js', 'app.css', 'icon.svg', 'fonts/mona-sans-latin.woff2']
const LONGEST_WAIT = 3000

self.addEventListener('install', (event) => {
  self.skipWaiting()
  const fresh = PAGE.map((file) => new Request(file, { cache: 'reload' }))
  event.waitUntil(caches.open(FILES).then((cache) => cache.addAll(fresh)))
})
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

// "…/index.html?again" and "…/" are the same page.
const fileOf = (request) => request.url.replace(/(index\.html)?([?#].*)?$/, '')

const fromDevice = async (request) =>
  (await caches.match(fileOf(request), { cacheName: FILES })) ?? Response.error()

async function fromNetwork(request) {
  const response = await fetch(request, { cache: 'no-cache', signal: AbortSignal.timeout(LONGEST_WAIT) })
  if (response.ok) await (await caches.open(FILES)).put(fileOf(request), response.clone())
  return response
}

async function answer(request) {
  if (await caches.match(CUT_MARK, { cacheName: SWITCH })) return fromDevice(request)
  return fromNetwork(request).catch(() => fromDevice(request))
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) event.respondWith(answer(request))
})

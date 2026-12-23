// Keeps a copy of InstaAudit in the browser, so it opens without a connection. It only ever
// stores the app's own files: the lists live in IndexedDB and never pass through here.
//
// vite.config.ts fills in the two constants when it builds the site. Every build that changes
// anything has another VERSION, so the browser sees a new worker and fetches a new copy.
//
// To do away with it one day, don't just delete this file: browsers that have it would keep it.
// Release one that deletes its caches and calls self.registration.unregister() instead.
const VERSION = '@@VERSION@@'
const FILES = ['@@FILES@@']

// Every site under the same github.io address shares one cache storage, so the name says whose.
const PREFIX = 'instaaudit-'
const CACHE = PREFIX + VERSION
const HOME = new URL('./', self.location).href
// With a connection too poor to answer in this time, the copy opens instead.
const PATIENCE = 3000

self.addEventListener('install', (event) => event.waitUntil(store()))

// There is no skipWaiting: the new worker takes over once every open page of the old version is
// closed. Until then the old copy stays whole, so those pages can still load the rest of it.
self.addEventListener('activate', (event) => event.waitUntil(forgetOldCopies()))

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  // The userscript runs inside the user's logged-in instagram.com session, so it always comes
  // from the site, never from a copy, whatever FILES holds.
  if (url.pathname.endsWith('.user.js')) return
  if (request.mode === 'navigate') {
    // Only the app itself. The userscript opens in a tab too, and must come from the site.
    const page = url.origin + url.pathname
    if (page === HOME || page === HOME + 'index.html') event.respondWith(newestPage())
    return
  }
  event.respondWith(stored(request).then((copy) => copy ?? fetch(request)))
})

/** All of the files or none of them: a copy with a piece missing would open to a blank page. */
async function store() {
  const cache = await caches.open(CACHE)
  try {
    await cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))
    // Just after a release the site can still hand out the page before it, which would ask for
    // files this copy doesn't have. The browser tries again on the next visit.
    const page = await (await stored(HOME)).text()
    // Scripts, styles and preloads alike: any of them from another release would leave a copy
    // that is half one version and half the other.
    const scripts = [...page.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((match) => match[1])
    if (scripts.length === 0 || !scripts.every((script) => FILES.includes(script))) {
      throw new Error('The page and its files are from different versions.')
    }
  } catch (err) {
    await caches.delete(CACHE)
    throw err
  }
}

async function forgetOldCopies() {
  const names = await caches.keys()
  await Promise.all(
    names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n))
  )
}

/** Undefined when there is no copy, or the browser won't open its storage. */
async function stored(request) {
  try {
    const cache = await caches.open(CACHE)
    return await cache.match(request, { ignoreVary: true })
  } catch {
    return undefined
  }
}

/** The page as it is on the site now, or the copy when the site can't be reached. */
async function newestPage() {
  const fresh = fetch(HOME, { cache: 'no-cache' })
  const late = new Promise((resolve) => setTimeout(resolve, PATIENCE))
  // Its failure may come after nobody is waiting for it any more.
  fresh.catch(() => {})
  const response = await Promise.race([fresh, late]).catch(() => undefined)
  if (response?.ok) return response
  return (await stored(HOME)) ?? fresh
}

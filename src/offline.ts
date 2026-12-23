/** Has the browser keep a copy of the app, so it opens without a connection. The worker that does
 *  it is src/sw.js. Everything else works the same without it, so a browser that refuses (in a
 *  private window, say) is no news to anyone. */
export function keepForOffline(): void {
  if (!import.meta.env.PROD) return
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    } catch {
      // no offline copy here
    }
  })
}

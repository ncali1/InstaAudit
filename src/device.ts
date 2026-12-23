/** Held in a hand and touched. Decides which way round lists are most likely to be copied. */
export function isPhone(): boolean {
  return window.matchMedia('(pointer: coarse) and (max-width: 999px)').matches
}

/** iPhone and iPad browsers can clear what a site saved after a week without a visit. An app on
 *  the Home Screen is spared that, but starts out empty: it shares nothing with the browser. */
export function shouldMoveToHomeScreen(): boolean {
  const ua = navigator.userAgent
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  return ios && !window.matchMedia('(display-mode: standalone)').matches
}

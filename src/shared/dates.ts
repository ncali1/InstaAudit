/** "Dec 21", in the reader's own language and order. The year is added when it isn't this one, so
 *  a date is never ambiguous and rarely longer than it needs to be. */
export function formatDay(iso: string, today = new Date()): string {
  const date = new Date(iso)
  return date.toLocaleDateString(undefined, {
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

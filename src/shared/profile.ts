/** Where an account lives on Instagram. Always built from the username, never read from a file or
 *  from storage, so a link can only ever lead to instagram.com. */
export function profileUrl(username: string): string {
  return `https://www.instagram.com/${encodeURIComponent(username)}/`
}

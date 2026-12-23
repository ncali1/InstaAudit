/** RFC 9285. A QR code packs these 45 characters more tightly than any others, so bytes written
 *  this way cost it only 3% more than raw ones, and every reader returns them unharmed. */
const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:'
const VALUES = new Map([...ALPHABET].map((c, i) => [c, i]))

export function toBase45(bytes: Uint8Array): string {
  let text = ''
  for (let i = 0; i < bytes.length; i += 2) {
    const pair = i + 1 < bytes.length
    const n = pair ? bytes[i] * 256 + bytes[i + 1] : bytes[i]
    text += ALPHABET[n % 45] + ALPHABET[Math.floor(n / 45) % 45]
    if (pair) text += ALPHABET[Math.floor(n / 2025)]
  }
  return text
}

/** Null when the text is not base45. */
export function fromBase45(text: string): Uint8Array<ArrayBuffer> | null {
  if (text.length % 3 === 1) return null
  const bytes = new Uint8Array(Math.floor(text.length / 3) * 2 + (text.length % 3 === 2 ? 1 : 0))
  for (let i = 0, at = 0; i < text.length; i += 3) {
    const pair = i + 2 < text.length
    const [c, d, e] = [text[i], text[i + 1], pair ? text[i + 2] : '0'].map((x) => VALUES.get(x))
    if (c === undefined || d === undefined || e === undefined) return null
    const n = c + d * 45 + e * 2025
    if (n > (pair ? 0xffff : 0xff)) return null
    if (pair) bytes[at++] = n >> 8
    bytes[at++] = n & 0xff
  }
  return bytes
}

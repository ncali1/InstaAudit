/** A 5x5 pixel pattern for a handle, mirrored left to right. Returns the filled [x, y] cells. */
export function identicon(handle: string): [number, number][] {
  let hash = 2166136261
  for (const char of handle.toLowerCase()) {
    hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 16777619)
  }
  // Final mix, so handles that differ only in the last character still look different.
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507)
  hash ^= hash >>> 13

  const cells: [number, number][] = []
  for (let i = 0; i < 15; i++) {
    if (((hash >>> i) & 1) === 0) continue
    const x = i % 3
    const y = Math.floor(i / 3)
    cells.push([x, y])
    if (x < 2) cells.push([4 - x, y])
  }
  // An empty pattern would look like a missing image.
  return cells.length > 0 ? cells : [[2, 2]]
}

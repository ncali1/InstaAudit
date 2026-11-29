import type { CompareResult } from './types'

export type SignalKind = 'stayed' | 'missing' | 'renamed' | 'added'

/** One dot: usually one account, or several of the same kind once a list outgrows the field. */
export interface FieldCell {
  kind: SignalKind
  count: number
  /** Handles behind the dot. Empty for accounts that stayed: nothing about them changed. */
  handles: string[]
}

export interface Field {
  cells: FieldCell[]
  /** The most accounts a single dot stands for. */
  perDot: number
}

function chunk(kind: SignalKind, handles: string[], size: number): FieldCell[] {
  const cells: FieldCell[] = []
  for (let i = 0; i < handles.length; i += size) {
    const part = handles.slice(i, i + size)
    cells.push({ kind, count: part.length, handles: part })
  }
  return cells
}

/** Fisher-Yates with a fixed seed: the same comparison always draws the same field. */
function shuffle<T>(items: T[]): T[] {
  const out = [...items]
  let seed = 48271
  for (let i = out.length - 1; i > 0; i--) {
    seed = (seed * 48271) % 2147483647
    const j = seed % (i + 1)
    const held = out[i]
    out[i] = out[j]
    out[j] = held
  }
  return out
}

/** Turns a comparison into dots, about `maxDots` of them at most. Dots are never mixed between
 *  kinds, so a single departure in a huge list still gets a dot of its own. */
export function buildField(result: CompareResult, maxDots = 1600): Field {
  const { missing, renamed, added, inBoth } = result
  const total = inBoth + missing.length + added.length
  const perDot = Math.max(1, Math.ceil(total / maxDots))

  const stayed: FieldCell[] = []
  for (let left = inBoth - renamed.length; left > 0; left -= perDot) {
    stayed.push({ kind: 'stayed', count: Math.min(left, perDot), handles: [] })
  }
  return {
    perDot,
    cells: shuffle([
      ...stayed,
      ...chunk('missing', missing.map((x) => x.username), perDot),
      ...chunk('renamed', renamed.map((x) => x.after.username), perDot),
      ...chunk('added', added.map((x) => x.username), perDot)
    ])
  }
}

export interface Grid {
  cols: number
  rows: number
  /** Width and height of one cell. */
  size: number
}

/** The largest square cell, up to `maxSize`, that fits `count` cells into the box. */
export function fitGrid(count: number, width: number, height: number, maxSize = 22): Grid {
  if (count <= 0 || width <= 0 || height <= 0) return { cols: 0, rows: 0, size: 0 }
  let size = Math.min(maxSize, Math.sqrt((width * height) / count), width, height)
  let cols = Math.floor(width / size)
  while (Math.ceil(count / cols) * size > height) {
    size *= 0.98
    cols = Math.floor(width / size)
  }
  return { cols, rows: Math.ceil(count / cols), size }
}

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

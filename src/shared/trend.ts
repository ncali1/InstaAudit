import type { Snapshot } from './types'

export interface TrendPoint {
  id: string
  loadedAt: string
  count: number
  /** Position on a 0-100 plot, left to right. */
  x: number
  /** Position on a 0-100 plot, top to bottom: a higher count sits higher, so a smaller y. */
  y: number
}

export interface Trend {
  points: TrendPoint[]
  min: number
  max: number
  /** SVG path through the points, in the same 0-100 units. Empty with no snapshots. */
  line: string
  /** The line closed down to the bottom edge, for a filled area under it. */
  area: string
}

const PAD_X = 4
const PAD_Y = 14

const round = (n: number): number => Math.round(n * 10) / 10

/** Lays out each snapshot's account count on a 0-100 by 0-100 plot, oldest on the left.
 *  Snapshots are spaced evenly by order rather than by date, so several taken close together
 *  stay readable; the dates are labelled separately. When every count is the same, the line
 *  sits in the middle instead of on an edge. */
export function buildTrend(snapshots: Snapshot[]): Trend {
  const counts = snapshots.map((s) => s.accounts.length)
  if (counts.length === 0) return { points: [], min: 0, max: 0, line: '', area: '' }

  const min = Math.min(...counts)
  const max = Math.max(...counts)
  const span = max - min
  const last = snapshots.length - 1

  const points = snapshots.map((s, i) => ({
    id: s.id,
    loadedAt: s.loadedAt,
    count: counts[i],
    x: round(last === 0 ? 50 : PAD_X + (i * (100 - 2 * PAD_X)) / last),
    y: round(span === 0 ? 50 : PAD_Y + ((max - counts[i]) * (100 - 2 * PAD_Y)) / span)
  }))

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ')
  const area = `${line} L${points[last].x} 100 L${points[0].x} 100 Z`
  return { points, min, max, line, area }
}

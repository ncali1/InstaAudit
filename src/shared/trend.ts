import type { Snapshot } from './types'
import { compareLists } from './compare'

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

/** Each snapshot's hit area, as percentages of the plot. Neighbours share the boundary halfway
 *  between them and the outer two reach the edges, so no part of the plot is without one. */
export function trendColumns(points: TrendPoint[]): { left: number; width: number }[] {
  return points.map(({ x }, i) => {
    const left = i === 0 ? 0 : (points[i - 1].x + x) / 2
    const right = i === points.length - 1 ? 100 : (x + points[i + 1].x) / 2
    return { left, width: right - left }
  })
}

/** How wide the plot has to be for its narrowest column to span `target` pixels. */
export function plotWidthFor(points: TrendPoint[], target: number): number {
  const widths = trendColumns(points).map((c) => c.width)
  return widths.length === 0 ? 0 : Math.ceil((target * 100) / Math.min(...widths))
}

export interface Delta {
  previousId: string
  gained: number
  lost: number
}

/** What changed between each snapshot and the one before it, by snapshot id. The oldest snapshot
 *  has nothing before it, so it has no entry. */
export function buildDeltas(snapshots: Snapshot[]): Map<string, Delta> {
  const map = new Map<string, Delta>()
  for (let i = 1; i < snapshots.length; i++) {
    const result = compareLists(snapshots[i - 1].accounts, snapshots[i].accounts)
    map.set(snapshots[i].id, {
      previousId: snapshots[i - 1].id,
      gained: result.added.length,
      lost: result.missing.length
    })
  }
  return map
}

import { describe, expect, it } from 'vitest'
import { buildDeltas, buildTrend, plotWidthFor, trendColumns } from './trend'
import type { Snapshot } from './types'

const snap = (id: string, count: number): Snapshot => ({
  id,
  fileName: `${id}.json`,
  format: 'json',
  loadedAt: `2026-11-${id.padStart(2, '0')}T00:00:00.000Z`,
  duplicatesDropped: 0,
  accounts: Array.from({ length: count }, (_, i) => ({
    username: `user${i}`,
    href: `https://www.instagram.com/user${i}/`
  }))
})

describe('buildTrend', () => {
  it('returns nothing to draw without snapshots', () => {
    expect(buildTrend([])).toEqual({ points: [], min: 0, max: 0, line: '', area: '' })
  })

  it('centres a single snapshot', () => {
    const { points, line } = buildTrend([snap('1', 40)])
    expect(points).toHaveLength(1)
    expect(points[0]).toMatchObject({ x: 50, y: 50, count: 40 })
    expect(line).toBe('M50 50')
  })

  it('keeps a flat history on the middle line', () => {
    const { points, min, max } = buildTrend([snap('1', 30), snap('2', 30), snap('3', 30)])
    expect(points.map((p) => p.y)).toEqual([50, 50, 50])
    expect([min, max]).toEqual([30, 30])
  })

  it('spaces snapshots evenly from left to right, oldest first', () => {
    const { points } = buildTrend([snap('1', 10), snap('2', 20), snap('3', 15)])
    expect(points.map((p) => p.x)).toEqual([4, 50, 96])
  })

  it('puts the highest count at the top and the lowest at the bottom', () => {
    const { points, min, max } = buildTrend([snap('1', 10), snap('2', 20), snap('3', 15)])
    expect([min, max]).toEqual([10, 20])
    expect(points[1].y).toBe(14)
    expect(points[0].y).toBe(86)
    expect(points[2].y).toBe(50)
  })

  it('closes the area down to the bottom edge under the line', () => {
    const { line, area } = buildTrend([snap('1', 10), snap('2', 20)])
    expect(line).toBe('M4 86 L96 14')
    expect(area).toBe('M4 86 L96 14 L96 100 L4 100 Z')
  })
})

describe('buildDeltas', () => {
  it('reports what each snapshot gained and lost against the one before it', () => {
    const deltas = buildDeltas([snap('1', 10), snap('2', 14), snap('3', 11)])
    expect(deltas.get('2')).toEqual({ previousId: '1', gained: 4, lost: 0 })
    expect(deltas.get('3')).toEqual({ previousId: '2', gained: 0, lost: 3 })
  })

  it('has no entry for the oldest snapshot', () => {
    expect(buildDeltas([snap('1', 10)]).size).toBe(0)
    expect(buildDeltas([]).size).toBe(0)
  })
})

describe('trend columns', () => {
  it.each([1, 2, 3, 8, 12, 60])('cover the plot from edge to edge with no gap or overlap, with %i points', (n) => {
    const { points } = buildTrend(Array.from({ length: n }, (_, i) => snap(`s${i}`, i + 1)))
    const columns = trendColumns(points)
    columns.forEach((c, i) => {
      expect(c.left).toBeLessThanOrEqual(points[i].x)
      expect(c.left + c.width).toBeGreaterThanOrEqual(points[i].x)
      const end = i === 0 ? 0 : columns[i - 1].left + columns[i - 1].width
      expect(c.left).toBeCloseTo(end, 9)
    })
    expect(columns[n - 1].left + columns[n - 1].width).toBeCloseTo(100, 9)
  })

  it.each([1, 2, 6, 12, 60])('gives every column its target width, with %i points', (n) => {
    const { points } = buildTrend(Array.from({ length: n }, (_, i) => snap(`s${i}`, i + 1)))
    const plot = plotWidthFor(points, 44)
    for (const c of trendColumns(points)) {
      expect((c.width / 100) * plot).toBeGreaterThanOrEqual(43.999)
    }
  })

  it('needs no room for an empty history', () => {
    expect(plotWidthFor([], 44)).toBe(0)
  })
})

import { describe, expect, it } from 'vitest'
import { buildTrend } from './trend'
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

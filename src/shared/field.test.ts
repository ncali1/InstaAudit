import { describe, expect, it } from 'vitest'
import type { Account, CompareResult } from './types'
import { buildField, fitGrid, identicon } from './field'

const account = (username: string): Account => ({ username, href: '' })
const many = (prefix: string, n: number): Account[] =>
  Array.from({ length: n }, (_, i) => account(`${prefix}${i}`))

function result(inBoth: number, missing: number, renamed: number, added: number): CompareResult {
  return {
    inBoth,
    missing: many('m', missing),
    renamed: many('r', renamed).map((after) => ({ before: account('old'), after })),
    added: many('a', added),
    canDetectRenames: true
  }
}

describe('buildField', () => {
  it('gives every account one dot and does not count renames twice', () => {
    const { cells, perDot } = buildField(result(100, 4, 3, 6))
    const count = (kind: string): number => cells.filter((c) => c.kind === kind).length
    expect(perDot).toBe(1)
    expect(cells).toHaveLength(110)
    expect(['stayed', 'missing', 'renamed', 'added'].map(count)).toEqual([97, 4, 3, 6])
  })

  it('keeps a lone departure visible and every account counted in a huge list', () => {
    const { cells, perDot } = buildField(result(50000, 1, 0, 7))
    expect(perDot).toBe(32)
    expect(cells.length).toBeLessThanOrEqual(1603)
    expect(cells.filter((c) => c.kind === 'missing')).toEqual([
      { kind: 'missing', count: 1, handles: ['m0'] }
    ])
    expect(cells.reduce((sum, c) => sum + c.count, 0)).toBe(50008)
  })

  it('draws the same field for the same comparison, and nothing for an empty one', () => {
    expect(buildField(result(40, 3, 1, 2))).toEqual(buildField(result(40, 3, 1, 2)))
    expect(buildField(result(0, 0, 0, 0)).cells).toEqual([])
  })
})

describe('fitGrid', () => {
  it.each([
    [1, 300, 200],
    [911, 520, 220],
    [1603, 300, 180],
    [7, 30, 400]
  ])('fits %i cells inside %i by %i', (count, width, height) => {
    const grid = fitGrid(count, width, height)
    expect(grid.cols * grid.rows).toBeGreaterThanOrEqual(count)
    expect(grid.cols * grid.size).toBeLessThanOrEqual(width + 0.001)
    expect(grid.rows * grid.size).toBeLessThanOrEqual(height + 0.001)
  })

  it('handles an empty or hidden box', () => {
    expect(fitGrid(10, 0, 200).size).toBe(0)
    expect(fitGrid(0, 100, 100).cols).toBe(0)
  })
})

describe('identicon', () => {
  it('is stable, ignores case and mirrors left to right', () => {
    expect(identicon('Some.User')).toEqual(identicon('some.user'))
    const cells = identicon('some.user')
    for (const [x, y] of cells) expect(cells).toContainEqual([4 - x, y])
  })

  it('tells similar handles apart', () => {
    const patterns = ['user1', 'user2', 'user3', 'user4'].map((u) => String(identicon(u)))
    expect(new Set(patterns).size).toBe(4)
  })
})

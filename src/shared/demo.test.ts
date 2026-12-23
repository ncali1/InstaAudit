import { describe, expect, it } from 'vitest'
import { compareLists } from './compare'
import { demoSnapshots } from './demo'
import { buildSeating } from './seating'

describe('demoSnapshots', () => {
  const lists = demoSnapshots(new Date(2026, 5, 15))

  it('is the same every time, oldest first', () => {
    expect(demoSnapshots(new Date(2026, 5, 15))).toEqual(lists)
    const dates = lists.map((s) => s.loadedAt)
    expect([...dates].sort()).toEqual(dates)
  })

  it('has someone gone, new and renamed in the newest pair', () => {
    const result = compareLists(lists[6].accounts, lists[7].accounts)
    expect(result.missing).toHaveLength(11)
    expect(result.added).toHaveLength(19)
    expect(result.renamed).toHaveLength(3)
    expect(result.canDetectRenames).toBe(true)
  })

  it('never seats two people in one seat', () => {
    const { seats, bySnapshot } = buildSeating(lists)
    expect(new Set(seats.map((s) => s.account.id)).size).toBe(seats.length)
    lists.forEach((s) => expect(bySnapshot.get(s.id)?.size).toBe(s.accounts.length))
  })
})

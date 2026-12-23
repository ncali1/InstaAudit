import { describe, expect, it } from 'vitest'
import { compareLists } from './compare'
import { buildSeating, seatOf, seatStates, SeatState } from './seating'
import type { Account, Snapshot } from './types'

/** 'ann#1' is @ann with id 1; 'ann' has no id. */
const acc = (spec: string): Account => {
  const [username, id] = spec.split('#')
  return { username, id, href: `https://www.instagram.com/${username}/` }
}
const snap = (id: string, ...specs: string[]): Snapshot => ({
  id,
  fileName: `${id}.json`,
  format: 'json',
  loadedAt: `2026-11-${id.padStart(2, '0')}T00:00:00.000Z`,
  duplicatesDropped: 0,
  accounts: specs.map(acc)
})
const states = (snapshots: Snapshot[], a: number, b: number): Uint8Array =>
  seatStates(
    buildSeating(snapshots),
    snapshots,
    snapshots[a],
    snapshots[b],
    compareLists(snapshots[a].accounts, snapshots[b].accounts)
  )

describe('buildSeating', () => {
  it('seats accounts in the order they first appear', () => {
    const { seats, opening } = buildSeating([snap('1', 'ann#1', 'bo#2'), snap('2', 'cy#3', 'ann#1')])
    expect(seats.map((s) => s.account.username)).toEqual(['ann', 'bo', 'cy'])
    expect(opening).toBe(2)
  })

  it('remembers which lists each account was in', () => {
    const { seats } = buildSeating([snap('1', 'ann#1', 'bo#2'), snap('2', 'bo#2'), snap('3', 'ann#1')])
    expect([...seats[0].present]).toEqual([1, 0, 1])
    expect(seats[0]).toMatchObject({ first: 0, last: 2 })
    expect(seats[1]).toMatchObject({ first: 0, last: 1 })
  })

  it('keeps a renamed account in its seat', () => {
    const seating = buildSeating([snap('1', 'ann#1'), snap('2', 'annie#1')])
    expect(seating.seats).toHaveLength(1)
    expect(seating.seats[0].account.username).toBe('annie')
    expect(seatOf(seating, '1', 'ann')).toBe(0)
    expect(seatOf(seating, '2', '@Annie')).toBe(0)
  })

  it('gives a new account that took over a username its own seat', () => {
    const seating = buildSeating([snap('1', 'ann#1'), snap('2', 'ann#2', 'annie#1')])
    expect(seating.seats).toHaveLength(2)
    expect(seatOf(seating, '2', 'annie')).toBe(0)
    expect(seatOf(seating, '2', 'ann')).toBe(1)
  })

  it('does not hand a renamed account back its old username', () => {
    const seating = buildSeating([snap('1', 'ann#1'), snap('2', 'annie#1'), snap('3', 'ann', 'annie')])
    expect(seatOf(seating, '3', 'annie')).toBe(0)
    expect(seatOf(seating, '3', 'ann')).toBe(1)
  })

  it('matches by username when a list has no ids, and keeps the id it knew', () => {
    const seating = buildSeating([snap('1', 'ann#1'), snap('2', 'ann'), snap('3', 'annie#1')])
    expect(seating.seats).toHaveLength(1)
    expect(seating.seats[0].account.id).toBe('1')
  })
})

describe('seatStates', () => {
  it('tells apart who stayed, left, joined, renamed, left before and came later', () => {
    const history = [
      snap('1', 'old#9', 'stay#1', 'go#2', 'ren#3'),
      snap('2', 'stay#1', 'go#2', 'ren#3'),
      snap('3', 'stay#1', 'renamed#3', 'joined#4'),
      snap('4', 'stay#1', 'renamed#3', 'joined#4', 'later#5')
    ]
    expect([...states(history, 1, 2)]).toEqual([
      SeatState.Away,
      SeatState.Kept,
      SeatState.Gone,
      SeatState.Renamed,
      SeatState.New,
      SeatState.Later
    ])
  })

  it('seats everyone when there is only one list', () => {
    const only = [snap('1', 'ann#1', 'bo#2')]
    const all = seatStates(buildSeating(only), only, null, only[0], null)
    expect([...all]).toEqual([SeatState.Kept, SeatState.Kept])
  })

  it('shows exactly the accounts the comparison reports, for every pair of a mixed history', () => {
    // Lists with ids, without them, with renames, a taken-over username and people coming back.
    const history = [
      snap('1', 'a#1', 'b#2', 'c#3', 'd#4', 'e#5'),
      snap('2', 'a', 'b2', 'c', 'e', 'f'),
      snap('3', 'a#1', 'b2#2', 'd#4', 'e#8', 'f#6', 'g#7'),
      snap('4', 'a#1', 'b2#2', 'c#3', 'e#8', 'e5#5', 'g#7')
    ]
    for (let a = 0; a < history.length; a++) {
      for (let b = a + 1; b < history.length; b++) {
        const result = compareLists(history[a].accounts, history[b].accounts)
        const seen = states(history, a, b)
        const count = (state: SeatState): number => seen.filter((s) => s === state).length
        expect(
          [count(SeatState.Gone), count(SeatState.New), count(SeatState.Renamed), count(SeatState.Kept)],
          `${a + 1} to ${b + 1}`
        ).toEqual([
          result.missing.length,
          result.added.length,
          result.renamed.length,
          result.inBoth - result.renamed.length
        ])
      }
    }
  })
})

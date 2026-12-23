import { describe, expect, it } from 'vitest'
import { describeAttendance } from './attendance'
import { formatDay } from './dates'
import { SeatState, type Seat } from './seating'
import type { Snapshot } from './types'

const snapshots: Snapshot[] = [1, 8, 15, 22].map((day) => ({
  id: String(day),
  fileName: 'x.json',
  format: 'json',
  loadedAt: new Date(2026, 5, day, 12).toISOString(),
  accounts: [],
  duplicatesDropped: 0
}))
const d = (i: number): string => formatDay(snapshots[i].loadedAt)
const seat = (...present: number[]): Seat => ({
  account: { username: 'ann', href: '' },
  present: Uint8Array.from(present),
  first: present.indexOf(1),
  last: present.lastIndexOf(1)
})

describe('describeAttendance', () => {
  it('says when someone who left was first and last seen', () => {
    expect(describeAttendance(seat(1, 1, 0, 0), SeatState.Gone, snapshots, 1, 2)).toBe(
      `First seen ${d(0)}, last seen ${d(1)}`
    )
    expect(describeAttendance(seat(0, 1, 0, 0), SeatState.Gone, snapshots, 1, 2)).toBe(
      `Only seen on ${d(1)}`
    )
  })

  it('does not count what happened after the newer list as "last seen"', () => {
    expect(describeAttendance(seat(1, 1, 0, 1), SeatState.Gone, snapshots, 1, 2)).toBe(
      `First seen ${d(0)}, last seen ${d(1)}, back on ${d(3)}`
    )
  })

  it('tells someone who came back from someone new', () => {
    expect(describeAttendance(seat(1, 0, 1, 1), SeatState.New, snapshots, 1, 2)).toBe(
      `Came back. First seen ${d(0)}`
    )
    expect(describeAttendance(seat(0, 0, 1, 1), SeatState.New, snapshots, 1, 2)).toBe(
      `First seen ${d(2)}`
    )
  })

  it('says when an already empty seat was last taken', () => {
    expect(describeAttendance(seat(1, 0, 0, 0), SeatState.Away, snapshots, 1, 2)).toBe(
      `Left earlier. Last seen ${d(0)}`
    )
  })
})

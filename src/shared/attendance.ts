import type { Snapshot } from './types'
import { formatDay } from './dates'
import { SeatState, type Seat } from './seating'

/** What the lists say about one account, in a sentence. It only ever claims what they show: an
 *  account in the oldest list was first *seen* then, whenever it really started following. */
export function describeAttendance(
  seat: Seat,
  state: SeatState,
  snapshots: Snapshot[],
  aIndex: number,
  bIndex: number
): string {
  const day = (i: number): string => formatDay(snapshots[i].loadedAt)
  /** The last list before B with the account in it. */
  const lastBeforeB = (): number => {
    for (let i = bIndex - 1; i >= 0; i--) if (seat.present[i]) return i
    return seat.first
  }

  switch (state) {
    case SeatState.Gone: {
      const last = lastBeforeB()
      const seen =
        seat.first === last
          ? `Only seen on ${day(last)}`
          : `First seen ${day(seat.first)}, last seen ${day(last)}`
      const back = seat.present.indexOf(1, bIndex + 1)
      return back === -1 ? seen : `${seen}, back on ${day(back)}`
    }
    case SeatState.New:
      return seat.first < aIndex
        ? `Came back. First seen ${day(seat.first)}`
        : `First seen ${day(seat.first)}`
    case SeatState.Away:
      return `Left earlier. Last seen ${day(lastBeforeB())}`
    default:
      return `First seen ${day(seat.first)}`
  }
}

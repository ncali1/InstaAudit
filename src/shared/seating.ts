import type { Account, CompareResult, Snapshot } from './types'
import { normalizeUsername } from './parse'

/** One account's place in the house. An account keeps its seat for as long as there is a history:
 *  through a rename, and through leaving and coming back. */
export interface Seat {
  /** The account as it was last seen. */
  account: Account
  /** For each snapshot, oldest first: 1 if the account was in it. */
  present: Uint8Array
  /** Index of the first and last snapshots the account was in. */
  first: number
  last: number
}

export interface Seating {
  /** Seats in the order their accounts first appeared, so seats never move as lists are added. */
  seats: Seat[]
  /** How many of them were filled by the oldest snapshot. */
  opening: number
  /** Snapshot id -> normalized username in that snapshot -> seat index. */
  bySnapshot: Map<string, Map<string, number>>
}

/** Gives every account that was ever in a snapshot a seat of its own. `snapshots` is oldest first.
 *
 *  Accounts are recognised the way compareLists does it: by id when both sides have one, by
 *  username only when one of them doesn't. */
export function buildSeating(snapshots: Snapshot[]): Seating {
  const seats: Seat[] = []
  const byId = new Map<string, number>()
  /** Who holds each username now. A renamed account gives its old one up. */
  const byName = new Map<string, number>()
  const bySnapshot = new Map<string, Map<string, number>>()
  let opening = 0

  snapshots.forEach((snapshot, index) => {
    const seated = new Map<string, number>()
    const taken = new Set<number>()

    const sit = (account: Account, seatIndex: number): void => {
      const seat = seats[seatIndex]
      const name = normalizeUsername(account.username)
      const oldName = normalizeUsername(seat.account.username)
      if (oldName !== name && byName.get(oldName) === seatIndex) byName.delete(oldName)
      // A list without ids or names doesn't erase what an earlier one knew.
      seat.account = {
        ...account,
        id: account.id ?? seat.account.id,
        fullName: account.fullName ?? seat.account.fullName
      }
      seat.present[index] = 1
      seat.last = index
      if (seat.account.id) byId.set(seat.account.id, seatIndex)
      byName.set(name, seatIndex)
      seated.set(name, seatIndex)
      taken.add(seatIndex)
    }

    // Ids first, so an account that took over someone's old username can't take their seat too.
    const rest: Account[] = []
    for (const account of snapshot.accounts) {
      const known = account.id ? byId.get(account.id) : undefined
      if (known !== undefined && !taken.has(known)) sit(account, known)
      else rest.push(account)
    }
    for (const account of rest) {
      const known = byName.get(normalizeUsername(account.username))
      const sameAccount =
        known !== undefined && !taken.has(known) && !(account.id && seats[known].account.id)
      if (sameAccount) {
        sit(account, known)
        continue
      }
      seats.push({
        account,
        present: new Uint8Array(snapshots.length),
        first: index,
        last: index
      })
      sit(account, seats.length - 1)
    }

    bySnapshot.set(snapshot.id, seated)
    if (index === 0) opening = seats.length
  })

  return { seats, opening, bySnapshot }
}

/** The seat an account had in one snapshot. */
export function seatOf(
  seating: Seating,
  snapshotId: string,
  username: string
): number | undefined {
  return seating.bySnapshot.get(snapshotId)?.get(normalizeUsername(username))
}

/** What a seat looks like while two snapshots are compared. */
export const SeatState = {
  /** Not in either list, and not seen until after them. */
  Later: 0,
  /** Not in either list: the account had left before. */
  Away: 1,
  Kept: 2,
  Renamed: 3,
  New: 4,
  Gone: 5
} as const
export type SeatState = (typeof SeatState)[keyof typeof SeatState]

/** The state of every seat between `a` (older) and `b` (newer).
 *
 *  Gone, new and renamed come from the comparison itself, never from the seating, so the house
 *  always shows exactly the accounts the lists do. With no `result` (a single snapshot), everyone
 *  in `b` is simply there. */
export function seatStates(
  seating: Seating,
  snapshots: Snapshot[],
  a: Snapshot | null,
  b: Snapshot,
  result: CompareResult | null
): Uint8Array {
  const newest = snapshots.findIndex((s) => s.id === b.id)
  const states = new Uint8Array(seating.seats.length)
  seating.seats.forEach((seat, i) => {
    states[i] = seat.first > newest ? SeatState.Later : SeatState.Away
  })

  const mark = (snapshotId: string, account: Account, state: SeatState): void => {
    const i = seatOf(seating, snapshotId, account.username)
    if (i !== undefined) states[i] = state
  }
  for (const account of b.accounts) mark(b.id, account, SeatState.Kept)
  if (!a || !result) return states

  for (const account of result.added) mark(b.id, account, SeatState.New)
  for (const { after } of result.renamed) mark(b.id, after, SeatState.Renamed)
  for (const account of result.missing) mark(a.id, account, SeatState.Gone)
  return states
}

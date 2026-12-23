import type { ListFormat, Snapshot } from './types'

/** A whole history squeezed small enough to show to a camera. Most followers are in every list,
 *  so each account is written once and a list only says which accounts it holds, in order. */
interface Bundle {
  v: 1
  /** Username, id and full name, in three columns: like beside like compresses better. */
  people: [string[], string[], string[]]
  /** File name, date, format, then runs of accounts as start, length, start, length… */
  lists: [string, string, ListFormat, number[]][]
}

/** Limits on what a packed history may turn into. It is read from a camera, so it may come from
 *  anyone: without them a few kilobytes that inflate to gigabytes, or lists that repeat one long
 *  run, would freeze the tab. Both sit far above any real history, which writes each account once. */
export const MAX_UNPACKED_BYTES = 32 * 1024 * 1024
export const MAX_UNPACKED_ACCOUNTS = 2_000_000
/** The text the lists add up to once written out, their names included: a name in many lists
 *  is written in each. */
export const MAX_UNPACKED_TEXT = 64 * 1024 * 1024
export const MAX_UNPACKED_LISTS = 10_000

const TOO_BIG = 'There is more here than InstaAudit can take in at once.'
const NOT_A_HISTORY = 'These lists couldn’t be read. Try copying them again.'

async function pipe(
  bytes: Uint8Array<ArrayBuffer>,
  through: GenericTransformStream,
  limit = Infinity
): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Blob([bytes]).stream().pipeThrough(through as ReadableWritablePair)
  const reader = (stream as ReadableStream<Uint8Array>).getReader()
  const parts: Uint8Array[] = []
  let length = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    length += value.length
    if (length > limit) {
      await reader.cancel()
      throw new Error(TOO_BIG)
    }
    parts.push(value)
  }
  const whole = new Uint8Array(length)
  let at = 0
  for (const part of parts) {
    whole.set(part, at)
    at += part.length
  }
  return whole
}

const FORMATS = new Set(['json', 'csv', 'txt'])
const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')
const isCounts = (value: unknown): value is number[] =>
  Array.isArray(value) &&
  value.length % 2 === 0 &&
  value.every((item) => Number.isSafeInteger(item) && item >= 0)

/** Checks the shape of a bundle that came from outside, so a bad one fails with a message. */
function asBundle(value: unknown): Bundle {
  if (typeof value !== 'object' || value === null) throw new Error(NOT_A_HISTORY)
  const { v, people, lists } = value as Record<string, unknown>
  if (v !== 1) throw new Error('These lists come from another version of InstaAudit.')
  if (
    !Array.isArray(people) ||
    people.length !== 3 ||
    !people.every(isStrings) ||
    people[1].length !== people[0].length ||
    people[2].length !== people[0].length
  ) {
    throw new Error(NOT_A_HISTORY)
  }
  const goodList = (list: unknown): boolean =>
    Array.isArray(list) &&
    list.length === 4 &&
    typeof list[0] === 'string' &&
    typeof list[1] === 'string' &&
    FORMATS.has(list[2]) &&
    isCounts(list[3])
  if (!Array.isArray(lists) || !lists.every(goodList)) throw new Error(NOT_A_HISTORY)
  if (lists.length > MAX_UNPACKED_LISTS) throw new Error(TOO_BIG)
  return value as Bundle
}

export async function packHistory(snapshots: Snapshot[]): Promise<Uint8Array<ArrayBuffer>> {
  const numbers = new Map<string, number>()
  const bundle: Bundle = { v: 1, people: [[], [], []], lists: [] }
  for (const { fileName, loadedAt, format, accounts } of snapshots) {
    const runs: number[] = []
    for (const { username, id = '', fullName = '' } of accounts) {
      const key = JSON.stringify([username, id, fullName])
      let n = numbers.get(key)
      if (n === undefined) {
        n = numbers.size
        numbers.set(key, n)
        bundle.people[0].push(username)
        bundle.people[1].push(id)
        bundle.people[2].push(fullName)
      }
      if (runs.length > 0 && runs[runs.length - 2] + runs[runs.length - 1] === n) {
        runs[runs.length - 1]++
      } else {
        runs.push(n, 1)
      }
    }
    bundle.lists.push([fileName, loadedAt, format, runs])
  }
  return pipe(
    new TextEncoder().encode(JSON.stringify(bundle)),
    new CompressionStream('deflate-raw')
  )
}

/** Turns a packed history back into the text of an "Export history" file, so it goes through the
 *  same checks as any other file that is added. */
export async function unpackHistory(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  let text: string
  try {
    text = new TextDecoder().decode(
      await pipe(bytes, new DecompressionStream('deflate-raw'), MAX_UNPACKED_BYTES)
    )
  } catch (err) {
    throw err instanceof Error && err.message === TOO_BIG ? err : new Error(NOT_A_HISTORY)
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error(NOT_A_HISTORY)
  }
  const { people, lists } = asBundle(parsed)
  const [usernames, ids, fullNames] = people
  let total = 0
  let written = 0
  return JSON.stringify({
    instaAuditHistory: 1,
    snapshots: lists.map(([fileName, loadedAt, format, runs]) => {
      written += fileName.length + loadedAt.length
      if (written > MAX_UNPACKED_TEXT) throw new Error(TOO_BIG)
      const accounts: { username: string; id: string; fullName: string }[] = []
      for (let r = 0; r < runs.length; r += 2) {
        // A run can't reach past the people there are; one that starts past them adds nothing.
        const end = Math.min(runs[r] + runs[r + 1], usernames.length)
        for (let n = runs[r]; n < end; n++) {
          written += usernames[n].length + ids[n].length + fullNames[n].length
          if (++total > MAX_UNPACKED_ACCOUNTS || written > MAX_UNPACKED_TEXT) throw new Error(TOO_BIG)
          accounts.push({ username: usernames[n], id: ids[n], fullName: fullNames[n] })
        }
      }
      return { fileName, loadedAt, format, accounts }
    })
  })
}

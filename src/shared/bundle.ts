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

async function pipe(bytes: Uint8Array<ArrayBuffer>, through: GenericTransformStream): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Blob([bytes]).stream().pipeThrough(through as ReadableWritablePair)
  return new Uint8Array(await new Response(stream).arrayBuffer())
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
  const text = new TextDecoder().decode(
    await pipe(bytes, new DecompressionStream('deflate-raw'))
  )
  const { v, people, lists } = JSON.parse(text) as Bundle
  if (v !== 1) throw new Error('These lists come from another version of InstaAudit.')
  const [usernames, ids, fullNames] = people
  return JSON.stringify({
    instaAuditHistory: 1,
    snapshots: lists.map(([fileName, loadedAt, format, runs]) => {
      const accounts: { username: string; id: string; fullName: string }[] = []
      for (let r = 0; r < runs.length; r += 2) {
        const end = runs[r] + runs[r + 1]
        // A run can't reach past the people there are.
        for (let n = runs[r]; n < end && n < usernames.length; n++) {
          accounts.push({ username: usernames[n], id: ids[n], fullName: fullNames[n] })
        }
      }
      return { fileName, loadedAt, format, accounts }
    })
  })
}

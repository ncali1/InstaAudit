import { describe, expect, it } from 'vitest'
import {
  MAX_UNPACKED_ACCOUNTS,
  MAX_UNPACKED_BYTES,
  MAX_UNPACKED_LISTS,
  MAX_UNPACKED_TEXT,
  packHistory,
  unpackHistory
} from './bundle'
import { demoSnapshots } from './demo'
import { makeSnapshot, serializeHistory, snapshotsFromFile } from './snapshot'
import type { Snapshot } from './types'

const read = async (snapshots: Snapshot[]): Promise<Snapshot[]> =>
  snapshotsFromFile('copy.json', await unpackHistory(await packHistory(snapshots)), new Date(0))

describe('packing a history', () => {
  it('comes back exactly as it was, ids of the lists included', async () => {
    const history = demoSnapshots(new Date(2026, 11, 23))
    expect(await read(history)).toEqual(history)
  })

  it('keeps an order that jumps around, renames, and accounts with only a name', async () => {
    const account = (username: string, id?: string, fullName?: string) => ({
      username,
      href: `https://www.instagram.com/${username}/`,
      ...(id && { id }),
      ...(fullName && { fullName })
    })
    const list = (day: number, accounts: ReturnType<typeof account>[]): Snapshot =>
      makeSnapshot({
        fileName: `list-${day}.txt`,
        format: 'txt',
        loadedAt: new Date(2026, 0, day).toISOString(),
        accounts,
        duplicatesDropped: 0
      })
    const history = [
      list(1, [account('ann', '1', 'Ann ☕'), account('bob', '2'), account('cy')]),
      list(2, [account('cy'), account('bobby', '2'), account('ann', '1', 'Ann ☕')])
    ]
    expect(await read(history)).toEqual(history)
  })

  it('writes each account once, however many lists it is in', async () => {
    const history = demoSnapshots(new Date(2026, 11, 23))
    const packed = await packHistory(history)
    expect(packed.length).toBeLessThan(serializeHistory(history).length / 15)
  })

  it('refuses bytes that are not a packed history', async () => {
    await expect(unpackHistory(new Uint8Array([1, 2, 3]))).rejects.toThrow()
  })
})

/** Deflates `text` the way a packed history is, without checking what it says. */
const deflate = async (text: string): Promise<Uint8Array<ArrayBuffer>> => {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

describe('unpacking what the camera saw', () => {
  it('stops a small code that inflates past the limit, without inflating all of it', async () => {
    const bomb = await deflate(' '.repeat(MAX_UNPACKED_BYTES + 1))
    expect(bomb.length).toBeLessThan(64 * 1024)
    await expect(unpackHistory(bomb)).rejects.toThrow('more here than InstaAudit can take in')
  })

  it('stops lists that repeat one run to multiply the accounts', async () => {
    const people = [['ann'], ['1'], ['Ann']]
    const runs = Array.from({ length: MAX_UNPACKED_ACCOUNTS + 1 }, () => [0, 1]).flat()
    const bytes = await deflate(JSON.stringify({ v: 1, people, lists: [['a.txt', '2026-01-01', 'txt', runs]] }))
    await expect(unpackHistory(bytes)).rejects.toThrow('more here than InstaAudit can take in')
  })

  it('stops one long name repeated in list after list', async () => {
    const name = 'a'.repeat(1024 * 1024)
    const lists = Array.from({ length: MAX_UNPACKED_TEXT / name.length + 1 }, (_, i) => [`${i}.txt`, '2026-01-01', 'txt', [0, 1]])
    const bytes = await deflate(JSON.stringify({ v: 1, people: [[name], [''], ['']], lists }))
    await expect(unpackHistory(bytes)).rejects.toThrow('more here than InstaAudit can take in')
  })

  it('counts the names of the lists against the limit too', async () => {
    // The accounts alone stay just under the limit; with the lists' names they go over it.
    const name = 'a'.repeat(1024 * 1024)
    const count = Math.floor(MAX_UNPACKED_TEXT / name.length) - 1
    const fileName = 'f'.repeat(200_000)
    const lists = Array.from({ length: count }, () => [fileName, '2026-01-01', 'txt', [0, 1]])
    const bytes = await deflate(JSON.stringify({ v: 1, people: [[name], [''], ['']], lists }))
    await expect(unpackHistory(bytes)).rejects.toThrow('more here than InstaAudit can take in')
  })

  it('reads a run as long as any number can be as reaching only to the last person', async () => {
    const people = [['ann', 'bob'], ['1', '2'], ['Ann', 'Bob']]
    const runs = [1, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER]
    const bytes = await deflate(JSON.stringify({ v: 1, people, lists: [['a.txt', '2026-01-01', 'txt', runs]] }))
    const { snapshots } = JSON.parse(await unpackHistory(bytes)) as { snapshots: { accounts: { username: string }[] }[] }
    expect(snapshots[0]?.accounts.map((a) => a.username)).toEqual(['bob'])
  })

  it('stops too many lists, even empty ones', async () => {
    const lists = Array.from({ length: MAX_UNPACKED_LISTS + 1 }, () => ['a.txt', '2026-01-01', 'txt', []])
    const bytes = await deflate(JSON.stringify({ v: 1, people: [[], [], []], lists }))
    await expect(unpackHistory(bytes)).rejects.toThrow('more here than InstaAudit can take in')
  })

  it('reads runs that are empty or reach past the people there are as adding nothing more', async () => {
    const people = [['ann', 'bob'], ['1', '2'], ['Ann', 'Bob']]
    const runs = [5, 1_000_000, 0, 0, 1, 99]
    const bytes = await deflate(JSON.stringify({ v: 1, people, lists: [['a.txt', '2026-01-01', 'txt', runs]] }))
    const { snapshots } = JSON.parse(await unpackHistory(bytes)) as { snapshots: { accounts: { username: string }[] }[] }
    expect(snapshots[0]?.accounts.map((a) => a.username)).toEqual(['bob'])
  })

  it.each([
    ['not JSON', 'hello'],
    ['not an object', '42'],
    ['no people', JSON.stringify({ v: 1, lists: [] })],
    ['columns of different lengths', JSON.stringify({ v: 1, people: [['a'], [], ['A']], lists: [] })],
    ['a name that is not text', JSON.stringify({ v: 1, people: [[7], ['1'], ['A']], lists: [] })],
    ['no lists', JSON.stringify({ v: 1, people: [[], [], []] })],
    ['an unknown format', JSON.stringify({ v: 1, people: [[], [], []], lists: [['a', 'b', 'exe', []]] })],
    ['a negative run', JSON.stringify({ v: 1, people: [[], [], []], lists: [['a', 'b', 'txt', [-1, 1]]] })],
    ['an odd number of run counts', JSON.stringify({ v: 1, people: [[], [], []], lists: [['a', 'b', 'txt', [0]]] })]
  ])('refuses a bundle with %s, with a message rather than a crash', async (_what, text) => {
    await expect(unpackHistory(await deflate(text))).rejects.toThrow('couldn’t be read')
  })

  it('still says when the lists come from another version', async () => {
    const bytes = await deflate(JSON.stringify({ v: 2, people: [[], [], []], lists: [] }))
    await expect(unpackHistory(bytes)).rejects.toThrow('another version')
  })
})

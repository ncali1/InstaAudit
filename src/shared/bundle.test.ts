import { describe, expect, it } from 'vitest'
import { packHistory, unpackHistory } from './bundle'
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

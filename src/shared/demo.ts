import type { Account, Snapshot } from './types'
import { profileUrl } from './profile'
import { makeSnapshot } from './snapshot'

/** A made-up audience, for looking around without a list of your own. The handles are random word
 *  pairs. Any of them could still belong to a real account, so the app shows no profile links
 *  for these. */
const FIRST =
  'amber birch cedar cobalt copper coral dapper dusty early fable faint fern gentle ginger hazel hollow idle indigo ivory jolly juniper kindly late linen lucky maple mellow misty mossy noble olive paper pebble pine plain plum quiet rainy rusty salty sleepy slow small sunday tidal velvet wander warm willow winter'.split(
    ' '
  )
const SECOND =
  'acorn atlas badger bakery beacon bicycle biscuit button canoe comet cricket ember falcon ferry fiddle garden harbor heron kettle ladder lantern lemon letter magpie marble meadow mitten moth notebook orchard otter parade pepper piano pocket postcard puddle quilt radio ribbon robin saddle sparrow studio teacup thimble tunnel turnip violet wagon'.split(
    ' '
  )
const JOIN = ['.', '_', '']

/** A small seeded generator, so the demo is the same every time. */
function random(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const title = (word: string): string => word[0].toUpperCase() + word.slice(1)

/** Eight lists, two weeks apart, the newest taken today. */
export function demoSnapshots(today: Date): Snapshot[] {
  const next = random(20)
  const used = new Set<string>()
  let id = 1000

  const handle = (): { username: string; fullName: string } => {
    for (;;) {
      const first = FIRST[Math.floor(next() * FIRST.length)]
      const second = SECOND[Math.floor(next() * SECOND.length)]
      const username = `${first}${JOIN[Math.floor(next() * JOIN.length)]}${second}`
      if (used.has(username)) continue
      used.add(username)
      return { username, fullName: `${title(first)} ${title(second)}` }
    }
  }
  const person = (): Account => {
    const { username, fullName } = handle()
    return { username, fullName, id: String(id++), href: profileUrl(username) }
  }
  const pick = (from: unknown[]): number => Math.floor(next() * from.length)

  let audience = Array.from({ length: 386 }, person)
  const left: Account[] = []
  const lists = [audience]
  for (const [gone, joined, renamed, back] of [
    [4, 9, 1, 0],
    [7, 6, 0, 0],
    [3, 14, 2, 1],
    [9, 8, 1, 0],
    [5, 11, 0, 1],
    [16, 5, 1, 0],
    [11, 17, 3, 2]
  ]) {
    audience = [...audience]
    const leaving = Array.from({ length: gone }, () => audience.splice(pick(audience), 1)[0])
    for (let i = 0; i < renamed; i++) {
      const at = pick(audience)
      const { username } = handle()
      audience[at] = { ...audience[at], username, href: profileUrl(username) }
    }
    for (let i = 0; i < back; i++) audience.push(left.splice(pick(left), 1)[0])
    for (let i = 0; i < joined; i++) audience.push(person())
    left.push(...leaving)
    lists.push(audience)
  }

  return lists.map((accounts, i) => {
    const date = new Date(today)
    date.setDate(date.getDate() - 14 * (lists.length - 1 - i))
    date.setHours(12, 0, 0, 0)
    const day = date.toLocaleDateString('en-CA')
    return makeSnapshot({
      fileName: `made-up-followers-${day}.json`,
      format: 'json',
      loadedAt: date.toISOString(),
      accounts,
      duplicatesDropped: 0
    })
  })
}

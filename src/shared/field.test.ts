import { describe, expect, it } from 'vitest'
import { identicon } from './field'

describe('identicon', () => {
  it('is stable, ignores case and mirrors left to right', () => {
    expect(identicon('Some.User')).toEqual(identicon('some.user'))
    const cells = identicon('some.user')
    for (const [x, y] of cells) expect(cells).toContainEqual([4 - x, y])
  })

  it('tells similar handles apart', () => {
    const patterns = ['user1', 'user2', 'user3', 'user4'].map((u) => String(identicon(u)))
    expect(new Set(patterns).size).toBe(4)
  })
})

import { describe, expect, it } from 'vitest'
import { matchesQuery } from './match'

const ann = { username: 'Ann.Reads', fullName: 'Ann Obi', href: '' }

describe('matchesQuery', () => {
  it('finds part of a username or name, whatever the case', () => {
    expect(matchesQuery(ann, 'reads')).toBe(true)
    expect(matchesQuery(ann, ' OBI ')).toBe(true)
    expect(matchesQuery(ann, 'bo.reads')).toBe(false)
  })

  it('ignores a leading @', () => {
    expect(matchesQuery(ann, '@ann')).toBe(true)
  })

  it('finds a renamed account by its old handle', () => {
    expect(matchesQuery(ann, 'annie', 'annie_1')).toBe(true)
  })

  it('copes with an account that has no name', () => {
    expect(matchesQuery({ username: 'bo', href: '' }, 'ann')).toBe(false)
  })
})

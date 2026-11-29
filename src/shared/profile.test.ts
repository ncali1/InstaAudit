import { describe, expect, it } from 'vitest'
import { profileUrl } from './profile'

describe('profileUrl', () => {
  it('points at the profile', () => {
    expect(profileUrl('alice.b_1')).toBe('https://www.instagram.com/alice.b_1/')
  })

  it.each([
    'javascript:alert(1)',
    '//evil.example',
    '@evil.example',
    '../../evil',
    'a/../../b',
    'x?next=https://evil.example#y',
    '"><img src=x>'
  ])('stays on instagram.com for %s', (username) => {
    const url = new URL(profileUrl(username))
    expect(url.protocol).toBe('https:')
    expect(url.host).toBe('www.instagram.com')
    expect(url.search + url.hash).toBe('')
  })
})

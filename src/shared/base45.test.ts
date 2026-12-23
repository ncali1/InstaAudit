import { describe, expect, it } from 'vitest'
import { fromBase45, toBase45 } from './base45'

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text)

describe('base45', () => {
  it('writes the examples from RFC 9285', () => {
    expect(toBase45(bytes('AB'))).toBe('BB8')
    expect(toBase45(bytes('Hello!!'))).toBe('%69 VD92EX0')
    expect(toBase45(bytes('base-45'))).toBe('UJCLQE7W581')
  })

  it('reads back every byte, in even and odd lengths', () => {
    const all = Uint8Array.from({ length: 256 }, (_, i) => i)
    expect(fromBase45(toBase45(all))).toEqual(all)
    expect(fromBase45(toBase45(all.subarray(1)))).toEqual(all.slice(1))
    expect(fromBase45('')).toEqual(new Uint8Array(0))
  })

  it('refuses anything else', () => {
    expect(fromBase45('BB8B')).toBeNull()
    expect(fromBase45('bb8')).toBeNull()
    expect(fromBase45(':::')).toBeNull()
    expect(fromBase45('::')).toBeNull()
  })
})

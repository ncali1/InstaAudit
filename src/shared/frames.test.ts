import { describe, expect, it } from 'vitest'
import { createReceiver, createSender } from './frames'

/** Bytes with no pattern to them, the same on every run. */
function noise(length: number, seed = 1): Uint8Array<ArrayBuffer> {
  let state = seed
  return Uint8Array.from({ length }, () => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0
    return state >>> 16
  })
}

describe('sending bytes from a screen to a camera', () => {
  it('needs each code once when none is missed', async () => {
    const bytes = noise(1000)
    const sender = await createSender(bytes, 100)
    const receiver = createReceiver()
    expect(sender.count).toBe(10)
    for (let n = 0; n < 9; n++) expect(await receiver.accept(sender.frame(n))).toBeNull()
    expect(receiver.progress()).toBeCloseTo(0.9)
    expect(await receiver.accept(sender.frame(9))).toEqual(bytes)
  })

  it('makes up for missed codes with a few more, whichever were missed', async () => {
    const bytes = noise(20_001)
    const sender = await createSender(bytes, 244)
    for (const start of [0, 7, 40, 5000, 65_500]) {
      const receiver = createReceiver()
      let seen = 0
      let got: Uint8Array | null = null
      // Two of every three are missed.
      for (let n = start; !got; n += 3) {
        got = await receiver.accept(sender.frame(n))
        seen++
        expect(seen).toBeLessThan(sender.count + 16)
      }
      expect(got).toEqual(bytes)
    }
  })

  it('learns nothing from seeing the same code again', async () => {
    const sender = await createSender(noise(1000), 100)
    const receiver = createReceiver()
    await receiver.accept(sender.frame(3))
    await receiver.accept(sender.frame(3))
    expect(receiver.progress()).toBeCloseTo(0.1)
  })

  it('fits something tiny in a single code', async () => {
    const sender = await createSender(noise(3), 100)
    expect(await createReceiver().accept(sender.frame(812))).toEqual(noise(3))
  })

  it('starts over when other lists, or another size of code, come into view', async () => {
    const receiver = createReceiver()
    const first = await createSender(noise(1000), 100)
    for (let n = 0; n < 9; n++) await receiver.accept(first.frame(n))
    const second = await createSender(noise(300, 2), 100)
    expect(await receiver.accept(second.frame(0))).toBeNull()
    expect(receiver.progress()).toBeCloseTo(1 / 3)
    const larger = await createSender(noise(300, 2), 300)
    expect(await receiver.accept(larger.frame(0))).toEqual(noise(300, 2))
  })

  it('ignores every other QR code', async () => {
    const receiver = createReceiver()
    for (const text of ['', 'https://example.com', 'IA1:', 'IA1:hello', 'IA1:000000', 'IA2:BB8']) {
      expect(await receiver.accept(text)).toBeNull()
    }
    expect(receiver.progress()).toBe(0)
  })

  it('hands nothing over when a code was misread, and can begin again', async () => {
    const bytes = noise(300)
    const sender = await createSender(bytes, 100)
    const receiver = createReceiver()
    const frame = sender.frame(1)
    const at = 60
    const bent = frame.slice(0, at) + (frame[at] === '0' ? '1' : '0') + frame.slice(at + 1)
    await receiver.accept(sender.frame(0))
    await receiver.accept(bent)
    expect(await receiver.accept(sender.frame(2))).toBeNull()
    expect(receiver.progress()).toBe(0)
    await receiver.accept(sender.frame(0))
    await receiver.accept(sender.frame(1))
    expect(await receiver.accept(sender.frame(2))).toEqual(bytes)
  })
})

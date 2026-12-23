import { describe, expect, it } from 'vitest'
import { MAX_FRAME_BYTES, MIN_BLOCK_SIZE, createReceiver, createSender } from './frames'
import { fromBase45, toBase45 } from './base45'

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
    const bytes = noise(2440)
    const sender = await createSender(bytes, 244)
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
    const sender = await createSender(noise(2440), 244)
    const receiver = createReceiver()
    await receiver.accept(sender.frame(3))
    await receiver.accept(sender.frame(3))
    expect(receiver.progress()).toBeCloseTo(0.1)
  })

  it('fits something tiny in a single code', async () => {
    const sender = await createSender(noise(3), 244)
    expect(await createReceiver().accept(sender.frame(812))).toEqual(noise(3))
  })

  it('starts over when other lists, or another size of code, come into view', async () => {
    const receiver = createReceiver()
    const first = await createSender(noise(2440), 244)
    for (let n = 0; n < 9; n++) await receiver.accept(first.frame(n))
    const second = await createSender(noise(732, 2), 244)
    // One code of them could be a stray: the transfer under way is kept until a second shows.
    expect(await receiver.accept(second.frame(0))).toBeNull()
    expect(receiver.progress()).toBeCloseTo(0.9)
    expect(await receiver.accept(second.frame(1))).toBeNull()
    expect(receiver.progress()).toBeCloseTo(2 / 3)
    const larger = await createSender(noise(732, 2), 732)
    expect(await receiver.accept(larger.frame(0))).toBeNull()
    expect(await receiver.accept(larger.frame(1))).toEqual(noise(732, 2))
  })

  it('ignores every other QR code', async () => {
    const receiver = createReceiver()
    for (const text of ['', 'https://example.com', 'IA1:', 'IA1:hello', 'IA1:000000', 'IA2:BB8']) {
      expect(await receiver.accept(text)).toBeNull()
    }
    expect(receiver.progress()).toBe(0)
  })

  it('hands nothing over when a code was misread, and can begin again', async () => {
    const bytes = noise(732)
    const sender = await createSender(bytes, 244)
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

/** A code like the sender's, with its header set to whatever a hostile code might claim. */
function forgedFrame(blockCount: number, length: number, blockSize = 244): string {
  const code = new Uint8Array(16 + blockSize)
  const view = new DataView(code.buffer)
  view.setUint16(8, blockCount)
  view.setUint32(10, length)
  return 'IA1:' + toBase45(code)
}

describe('receiving codes from anyone', () => {
  it('ignores a code whose header claims more than a transfer may carry', async () => {
    const receiver = createReceiver()
    const length = MAX_FRAME_BYTES + 244
    expect(await receiver.accept(forgedFrame(Math.ceil(length / 244), length))).toBeNull()
    expect(receiver.progress()).toBe(0)
  })

  it('ignores a code cut into blocks too small, which would mean far too many of them', async () => {
    const receiver = createReceiver()
    // Within the byte limit, but 65,535 blocks of 32 bytes.
    const length = 65_535 * 32
    expect(length).toBeLessThanOrEqual(MAX_FRAME_BYTES)
    expect(await receiver.accept(forgedFrame(65_535, length, 32))).toBeNull()
    expect(receiver.progress()).toBe(0)
  })

  it('refuses to cut blocks smaller than a receiver takes', async () => {
    await expect(createSender(new Uint8Array(10), MIN_BLOCK_SIZE - 4)).rejects.toThrow('at least')
  })

  it('refuses to send more than a transfer may carry', async () => {
    await expect(createSender(new Uint8Array(MAX_FRAME_BYTES + 1), 676)).rejects.toThrow('too much')
  })

  it('keeps a transfer going when one stray code from something else is seen', async () => {
    const bytes = noise(2440)
    const sender = await createSender(bytes, 244)
    const receiver = createReceiver()
    for (let n = 0; n < 5; n++) await receiver.accept(sender.frame(n))
    expect(await receiver.accept(forgedFrame(3, 600))).toBeNull()
    expect(receiver.progress()).toBeCloseTo(0.5)
    let got: Uint8Array | null = null
    for (let n = 5; !got; n++) got = await receiver.accept(sender.frame(n))
    expect(got).toEqual(bytes)
  })

  it('moves on to other lists once a second code of them is seen', async () => {
    const first = await createSender(noise(2440, 1), 244)
    const second = await createSender(noise(488, 2), 244)
    const receiver = createReceiver()
    for (let n = 0; n < 5; n++) await receiver.accept(first.frame(n))
    expect(await receiver.accept(second.frame(0))).toBeNull()
    expect(await receiver.accept(second.frame(1))).toEqual(noise(488, 2))
  })

  it('tells transfers apart by their size as well as their fingerprint', async () => {
    const sender = await createSender(noise(488), 244)
    const receiver = createReceiver()
    await receiver.accept(sender.frame(0))
    // Same fingerprint and block size, other block count and length.
    const code = fromBase45(sender.frame(1).slice(4)) as Uint8Array
    const view = new DataView(code.buffer)
    view.setUint16(8, 3)
    view.setUint32(10, 600)
    expect(await receiver.accept('IA1:' + toBase45(code))).toBeNull()
    expect(receiver.progress()).toBeCloseTo(0.5)
  })
})

import { fromBase45, toBase45 } from './base45'

/** Sends bytes from a screen to a camera as an endless run of short texts, one per QR code.
 *
 *  A camera misses some codes, and there is no way for it to ask for one again. So the bytes are
 *  cut into blocks, and after showing each block once the sender goes on with mixes: random
 *  halves of the blocks, combined with XOR. Any `count` codes that differ enough are as good as
 *  any others, whichever ones were missed, and it takes about two more than `count` to be done.
 *
 *  Nothing is handed over until every block is known and the whole matches its fingerprint. */

/** Marks a code as one of ours, and which way of writing it. */
const MAGIC = 'IA1:'
/** Fingerprint, number of blocks, length in bytes, and which code this is. */
const PRINT = 8
const HEADER = PRINT + 2 + 4 + 2
const MAX_BLOCKS = 0xffff
/** The most bytes one transfer may carry, and the smallest block it may be cut into. A code's
 *  header comes from whatever the camera saw, and the receiver's memory and work grow with the
 *  number of blocks squared, so both are needed to bound it: together they hold a transfer to
 *  about 8,600 blocks. A real packed history is far smaller (and would take half an hour of
 *  codes at this size), and the app's two block sizes, 244 and 676, are both allowed. */
export const MAX_FRAME_BYTES = 2 * 1024 * 1024
export const MIN_BLOCK_SIZE = 244
const MAX_RECEIVED_BLOCKS = Math.ceil(MAX_FRAME_BYTES / MIN_BLOCK_SIZE)
const TOO_MUCH = 'There is too much here to copy with the camera.'

export interface FrameSender {
  /** How many blocks there are, so at least how many codes it takes. */
  count: number
  /** The text of the nth code. There is no last one. */
  frame(n: number): string
}

async function fingerprint(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).slice(0, PRINT)
}

/** Which blocks are mixed into code `seq`, as one bit per block. Both sides work it out from the
 *  number alone, so this must never change without a new MAGIC. */
function blocksIn(seq: number, count: number): Uint32Array {
  const bits = new Uint32Array(Math.ceil(count / 32))
  if (seq < count) {
    bits[seq >> 5] = (1 << (seq & 31)) >>> 0
    return bits
  }
  let state = Math.imul(seq, 0x9e3779b1) >>> 0
  for (let i = 0; i < bits.length; i++) {
    // mulberry32
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    bits[i] = (t ^ (t >>> 14)) >>> 0
  }
  if (count & 31) bits[bits.length - 1] &= (1 << (count & 31)) - 1
  bits[(seq % count) >> 5] |= 1 << (seq % count & 31)
  return bits
}

const has = (bits: Uint32Array, n: number): boolean => ((bits[n >> 5] >>> (n & 31)) & 1) === 1

function mix(into: Uint32Array, from: Uint32Array): void {
  for (let i = 0; i < into.length; i++) into[i] ^= from[i]
}

/** `blockSize` is in bytes and a multiple of 4. */
export async function createSender(
  bytes: Uint8Array<ArrayBuffer>,
  blockSize: number
): Promise<FrameSender> {
  if (blockSize < MIN_BLOCK_SIZE) throw new Error(`Blocks must be at least ${MIN_BLOCK_SIZE} bytes.`)
  const count = Math.max(1, Math.ceil(bytes.length / blockSize))
  if (count > MAX_BLOCKS || bytes.length > MAX_FRAME_BYTES) throw new Error(TOO_MUCH)
  const words = blockSize / 4
  const padded = new Uint8Array(count * blockSize)
  padded.set(bytes)
  const blocks = new Uint32Array(padded.buffer)

  const header = new Uint8Array(HEADER)
  const view = new DataView(header.buffer)
  header.set(await fingerprint(bytes))
  view.setUint16(PRINT, count)
  view.setUint32(PRINT + 2, bytes.length)

  return {
    count,
    frame(n) {
      const seq = n % (MAX_BLOCKS + 1)
      const bits = blocksIn(seq, count)
      const block = new Uint32Array(words)
      for (let i = 0; i < count; i++) {
        if (has(bits, i)) mix(block, blocks.subarray(i * words, (i + 1) * words))
      }
      view.setUint16(HEADER - 2, seq)
      const code = new Uint8Array(HEADER + blockSize)
      code.set(header)
      code.set(new Uint8Array(block.buffer), HEADER)
      return MAGIC + toBase45(code)
    }
  }
}

interface Row {
  bits: Uint32Array
  block: Uint32Array
}

export interface FrameReceiver {
  /** Takes the text of any QR code the camera saw. Resolves to the bytes once they are complete
   *  and check out, and to null until then. */
  accept(text: string): Promise<Uint8Array<ArrayBuffer> | null>
  /** How much is known, from 0 to 1. */
  progress(): number
}

export function createReceiver(): FrameReceiver {
  let key = ''
  /** A different transfer seen once, waiting for a second code to show it's really there, and
   *  the code it was seen in, taken in once it is. */
  let candidate = ''
  let candidateText = ''
  let count = 0
  let known = 0
  /** Row n is the mix whose first block is n, as in Gaussian elimination. */
  let rows: (Row | undefined)[] = []

  const start = (nextKey: string, nextCount: number): void => {
    key = nextKey
    count = nextCount
    known = 0
    rows = new Array<Row | undefined>(count)
  }

  const solve = (length: number): Uint8Array<ArrayBuffer> => {
    const words = (rows[0] as Row).block.length
    const whole = new Uint32Array(count * words)
    for (let n = count - 1; n >= 0; n--) {
      const { bits, block } = rows[n] as Row
      for (let m = n + 1; m < count; m++) {
        if (has(bits, m)) mix(block, whole.subarray(m * words, (m + 1) * words))
      }
      whole.set(block, n * words)
    }
    return new Uint8Array(whole.buffer, 0, length)
  }

  const receiver: FrameReceiver = {
    progress: () => (count === 0 ? 0 : known / count),
    async accept(text) {
      if (!text.startsWith(MAGIC)) return null
      const code = fromBase45(text.slice(MAGIC.length))
      if (!code || code.length <= HEADER || (code.length - HEADER) % 4 !== 0) return null
      const view = new DataView(code.buffer)
      const blockCount = view.getUint16(PRINT)
      const length = view.getUint32(PRINT + 2)
      const seq = view.getUint16(HEADER - 2)
      const blockSize = code.length - HEADER
      if (blockCount === 0 || Math.max(1, Math.ceil(length / blockSize)) !== blockCount) return null
      if (length > MAX_FRAME_BYTES || blockSize < MIN_BLOCK_SIZE || blockCount > MAX_RECEIVED_BLOCKS) {
        return null
      }

      // Other lists, or the same ones cut another way, start over: but only once a second code
      // of them is seen, so one stray or misread code can't throw away a transfer nearly done.
      const print = code.subarray(0, PRINT)
      const nextKey = `${print.join()}/${blockSize}/${blockCount}/${length}`
      if (nextKey !== key) {
        if (count > 0 && nextKey !== candidate) {
          candidate = nextKey
          candidateText = text
          return null
        }
        const held = nextKey === candidate ? candidateText : ''
        candidate = candidateText = ''
        start(nextKey, blockCount)
        if (held) {
          const done = await receiver.accept(held)
          if (done) return done
        }
      } else {
        candidate = candidateText = ''
      }
      if (known === count) return null

      const row: Row = {
        bits: blocksIn(seq, count),
        block: new Uint32Array(code.slice(HEADER).buffer)
      }
      for (let n = 0; n < count; n++) {
        if (!has(row.bits, n)) continue
        const other = rows[n]
        if (!other) {
          rows[n] = row
          known++
          break
        }
        mix(row.bits, other.bits)
        mix(row.block, other.block)
      }
      if (known < count) return null

      const bytes = solve(length)
      const real = await fingerprint(bytes)
      if (real.every((byte, i) => byte === print[i])) return bytes
      // Something was misread. Rather no lists than wrong ones: begin again.
      key = ''
      count = known = 0
      return null
    }
  }
  return receiver
}

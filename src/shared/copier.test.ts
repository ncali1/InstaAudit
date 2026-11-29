import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCopier, type CopyState } from './copier'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

const works = (): Promise<void> => Promise.resolve()

describe('createCopier', () => {
  it('reports a copy, then clears it', async () => {
    const seen: (CopyState | null)[] = []
    await createCopier(works, (s) => seen.push(s)).copy('a', 'text')
    expect(seen).toEqual([{ key: 'a', ok: true }])
    vi.advanceTimersByTime(1500)
    expect(seen).toEqual([{ key: 'a', ok: true }, null])
  })

  it('reports a refused copy instead of throwing', async () => {
    const seen: (CopyState | null)[] = []
    const refuse = (): Promise<void> => Promise.reject(new Error('denied'))
    await createCopier(refuse, (s) => seen.push(s)).copy('a', 'text')
    expect(seen).toEqual([{ key: 'a', ok: false }])
  })

  it('holds the full time after a repeated copy', async () => {
    const seen: (CopyState | null)[] = []
    const copier = createCopier(works, (s) => seen.push(s))
    await copier.copy('a', 'text')
    vi.advanceTimersByTime(1000)
    await copier.copy('a', 'text')
    vi.advanceTimersByTime(1000)
    expect(seen).not.toContain(null)
    vi.advanceTimersByTime(500)
    expect(seen[seen.length - 1]).toBeNull()
  })

  it('ignores a slow copy that a newer one replaced', async () => {
    const seen: (CopyState | null)[] = []
    let finishSlow = (): void => undefined
    const slow = new Promise<void>((resolve) => {
      finishSlow = resolve
    })
    const write = (text: string): Promise<void> => (text === 'slow' ? slow : Promise.resolve())
    const copier = createCopier(write, (s) => seen.push(s))
    const first = copier.copy('a', 'slow')
    await copier.copy('b', 'fast')
    finishSlow()
    await first
    expect(seen).toEqual([{ key: 'b', ok: true }])
  })

  it('reports nothing after cancel, whether waiting on the write or the timer', async () => {
    const seen: (CopyState | null)[] = []
    const copier = createCopier(works, (s) => seen.push(s))
    await copier.copy('a', 'text')
    copier.cancel()
    const pending = copier.copy('b', 'text')
    copier.cancel()
    await pending
    vi.runAllTimers()
    expect(seen).toEqual([{ key: 'a', ok: true }])
  })
})

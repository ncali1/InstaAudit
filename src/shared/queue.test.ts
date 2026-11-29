import { describe, expect, it } from 'vitest'
import { createQueue } from './queue'

/** A job that waits to be told to finish, and logs when it starts and ends. */
function heldJob(name: string, log: string[]): { job: () => Promise<void>; finish: () => void } {
  let finish = (): void => undefined
  const held = new Promise<void>((resolve) => {
    finish = resolve
  })
  return {
    job: async () => {
      log.push(`${name} starts`)
      await held
      log.push(`${name} ends`)
    },
    finish
  }
}

describe('createQueue', () => {
  it('holds a job added while another runs, then runs it', async () => {
    const log: string[] = []
    const enqueue = createQueue(() => undefined)
    const first = heldJob('first', log)
    const second = heldJob('second', log)
    const a = enqueue(first.job)
    const b = enqueue(second.job)

    second.finish()
    // Long enough for the second to have started, if nothing were holding it back.
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(log).toEqual(['first starts'])

    first.finish()
    await Promise.all([a, b])
    expect(log).toEqual(['first starts', 'first ends', 'second starts', 'second ends'])
  })

  it('starts at once when idle', async () => {
    const enqueue = createQueue(() => undefined)
    let started = 0
    const job = async (): Promise<void> => {
      started += 1
    }
    const first = enqueue(job)
    expect(started).toBe(1)
    await first
    const second = enqueue(job)
    expect(started).toBe(2)
    await second
  })

  it('stays busy until the last job is done', async () => {
    const busy: boolean[] = []
    const enqueue = createQueue((value) => busy.push(value))
    const first = heldJob('first', [])
    const second = heldJob('second', [])
    const a = enqueue(first.job)
    const b = enqueue(second.job)

    first.finish()
    await a
    expect(busy).toEqual([true])

    second.finish()
    await b
    expect(busy).toEqual([true, false])
  })

  it('carries on after a job fails', async () => {
    const busy: boolean[] = []
    const enqueue = createQueue((value) => busy.push(value))
    const failed = enqueue(() => Promise.reject(new Error('no')))
    let ran = false
    const next = enqueue(async () => {
      ran = true
    })

    await expect(failed).rejects.toThrow('no')
    await next
    expect(ran).toBe(true)
    expect(busy).toEqual([true, false])
  })
})

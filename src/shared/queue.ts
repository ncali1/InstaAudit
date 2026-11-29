/** Runs jobs one at a time, in the order they were added. `onBusy` hears true when work starts and
 *  false once nothing is left. A job that fails does not hold up the ones behind it. */
export function createQueue(
  onBusy: (busy: boolean) => void
): (job: () => Promise<void>) => Promise<void> {
  let tail: Promise<void> = Promise.resolve()
  let pending = 0
  return (job) => {
    pending += 1
    // An idle queue starts at once: reading the clipboard has to happen within the click.
    const idle = pending === 1
    if (idle) onBusy(true)
    const run = (idle ? job() : tail.then(job)).finally(() => {
      pending -= 1
      if (pending === 0) onBusy(false)
    })
    tail = run.catch(() => undefined)
    return run
  }
}

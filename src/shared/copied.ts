/** Says what a copy from another device brought: `fresh` of its `total` lists were not here yet. */
export function describeCopy(total: number, fresh: number): string {
  if (fresh === 0) {
    return total === 1
      ? 'Nothing new: that list was already here.'
      : `Nothing new: all ${total.toLocaleString()} lists were already here.`
  }
  const lists = fresh === 1 ? 'one' : fresh.toLocaleString()
  if (fresh === total) return `Copied ${lists} ${fresh === 1 ? 'list' : 'lists'}.`
  const rest = total - fresh
  return (
    `Copied ${lists} new ${fresh === 1 ? 'list' : 'lists'}. ` +
    (rest === 1 ? 'The other one was already here.' : `The other ${rest} were already here.`)
  )
}

import type { Account } from './types'

/** Whether a filter finds an account: by any part of its username, its name, or the username it
 *  used to have. A leading @ is ignored, since that is how handles are usually written. */
export function matchesQuery(account: Account, query: string, formerUsername?: string): boolean {
  const q = query.trim().replace(/^@/, '').toLowerCase()
  return [account.username, account.fullName, formerUsername].some((text) =>
    text?.toLowerCase().includes(q)
  )
}

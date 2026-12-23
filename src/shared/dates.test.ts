import { describe, expect, it } from 'vitest'
import { formatDay } from './dates'

describe('formatDay', () => {
  const today = new Date(2026, 5, 15)
  const on = (year: number): string => new Date(year, 11, 21, 12).toISOString()

  it('leaves out the year when it is this one', () => {
    expect(formatDay(on(2026), today)).not.toContain('2026')
    expect(formatDay(on(2026), today)).toContain('21')
  })

  it('names any other year', () => {
    expect(formatDay(on(2025), today)).toContain('2025')
  })
})

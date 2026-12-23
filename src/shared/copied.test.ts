import { expect, it } from 'vitest'
import { describeCopy } from './copied'

it('says how many lists came across, and how many were already here', () => {
  expect(describeCopy(8, 8)).toBe('Copied 8 lists.')
  expect(describeCopy(1, 1)).toBe('Copied one list.')
  expect(describeCopy(8, 1)).toBe('Copied one new list. The other 7 were already here.')
  expect(describeCopy(3, 2)).toBe('Copied 2 new lists. The other one was already here.')
  expect(describeCopy(8, 0)).toBe('Nothing new: all 8 lists were already here.')
  expect(describeCopy(1, 0)).toBe('Nothing new: that list was already here.')
})

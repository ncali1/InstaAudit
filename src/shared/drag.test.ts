import { describe, expect, it } from 'vitest'
import { createDragTracker, hasFiles } from './drag'

describe('hasFiles', () => {
  it('accepts a drag with files in it', () => {
    expect(hasFiles(['text/plain', 'Files'])).toBe(true)
  })

  it('ignores dragged text and links', () => {
    expect(hasFiles(['text/plain', 'text/uri-list'])).toBe(false)
    expect(hasFiles([])).toBe(false)
  })
})

describe('createDragTracker', () => {
  it('stays over the window while the pointer crosses children', () => {
    const drag = createDragTracker()
    expect(drag.enter()).toBe(true)
    // Moving onto a child enters it before leaving its parent.
    expect(drag.enter()).toBe(true)
    expect(drag.leave()).toBe(true)
    expect(drag.leave()).toBe(false)
  })

  it('starts again from nothing after a drop', () => {
    const drag = createDragTracker()
    drag.enter()
    drag.enter()
    expect(drag.drop()).toBe(false)
    drag.enter()
    expect(drag.leave()).toBe(false)
  })

  it('does not go below zero on an unmatched leave', () => {
    const drag = createDragTracker()
    expect(drag.leave()).toBe(false)
    drag.enter()
    expect(drag.leave()).toBe(false)
  })
})

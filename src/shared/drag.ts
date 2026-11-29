/** True for a drag that carries files, as opposed to text or a link from the page. */
export function hasFiles(types: readonly string[]): boolean {
  return types.includes('Files')
}

export interface DragTracker {
  /** Each returns whether the drag is still over the window. */
  enter: () => boolean
  leave: () => boolean
  drop: () => boolean
}

/** dragenter and dragleave fire for every child the pointer crosses, so count them: the drag has
 *  left the window only when every enter has been matched by a leave. */
export function createDragTracker(): DragTracker {
  let depth = 0
  return {
    enter: () => {
      depth += 1
      return true
    },
    leave: () => {
      depth = Math.max(0, depth - 1)
      return depth > 0
    },
    drop: () => {
      depth = 0
      return false
    }
  }
}

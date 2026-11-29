/** Which copy button was used last, and whether it worked. */
export interface CopyState {
  key: string
  ok: boolean
}

export interface Copier {
  copy: (key: string, text: string) => Promise<void>
  /** Forgets the last copy: no later state change comes from it. */
  cancel: () => void
}

/** Copies text and reports the outcome for `holdMs`, then reports null. The clipboard holds one
 *  thing, so a new copy takes over from the last: its timer stops, and if it was still being
 *  written its outcome is ignored. */
export function createCopier(
  write: (text: string) => Promise<void>,
  onChange: (state: CopyState | null) => void,
  holdMs = 1500
): Copier {
  let latest = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const cancel = (): void => {
    latest += 1
    clearTimeout(timer)
  }

  return {
    cancel,
    copy: async (key, text) => {
      cancel()
      const mine = latest
      let ok = true
      try {
        await write(text)
      } catch {
        ok = false
      }
      if (mine !== latest) return
      onChange({ key, ok })
      timer = setTimeout(() => onChange(null), holdMs)
    }
  }
}

/** Rejects, rather than throwing at once, where a page has no clipboard (plain http). */
export async function writeClipboard(text: string): Promise<void> {
  await navigator.clipboard.writeText(text)
}

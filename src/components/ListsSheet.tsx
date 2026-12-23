import { useEffect, useRef, useState, type JSX } from 'react'
import type { Snapshot } from '@shared/types'
import type { Delta } from '@shared/trend'
import { formatDay } from '@shared/dates'
import { CloseIcon, DownloadIcon, LockIcon, TrashIcon } from './icons'

interface Props {
  open: boolean
  /** Oldest first. */
  snapshots: Snapshot[]
  deltas: Map<string, Delta>
  /** Made-up lists can't be exported or deleted: they were never saved. */
  demo: boolean
  busy: boolean
  onClose: () => void
  onCompare: (index: number) => void
  onDelete: (id: string) => void
  onExport: () => void
}

/** Every list you have added, newest first: what is in it, what changed, and a way to delete it.
 *  A native modal <dialog>, like the how-to, so focus and Escape are the browser's job. */
function ListsSheet({
  open,
  snapshots,
  deltas,
  demo,
  busy,
  onClose,
  onCompare,
  onDelete,
  onExport
}: Props): JSX.Element {
  const ref = useRef<HTMLDialogElement>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // A question left unanswered withdraws itself.
  useEffect(() => {
    if (confirmId === null) return
    const timer = setTimeout(() => setConfirmId(null), 4000)
    return () => clearTimeout(timer)
  }, [confirmId])

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="lists-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="sheet-panel">
        <header className="sheet-header">
          <h2 id="lists-title">Your lists</h2>
          <button className="icon-button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>

        {snapshots.length === 0 ? (
          <p className="sheet-empty">
            Nothing here yet. Every followers list you add is kept in this browser.
          </p>
        ) : (
          <ol className="lists">
            {snapshots
              .map((s, index) => ({ s, index }))
              .reverse()
              .map(({ s, index }) => {
                const delta = deltas.get(s.id)
                const hasIds = s.accounts.every((a) => a.id)
                return (
                  <li key={s.id}>
                    <div className="list-facts">
                      <p className="list-date">{formatDay(s.loadedAt)}</p>
                      <p>
                        {s.accounts.length.toLocaleString()} followers
                        {delta
                          ? `, ${delta.lost.toLocaleString()} gone and ${delta.gained.toLocaleString()} new`
                          : ', your first list'}
                      </p>
                      {(!hasIds || s.duplicatesDropped > 0) && (
                        <p className="list-small">
                          {[
                            !hasIds && 'Has no account ids',
                            s.duplicatesDropped > 0 &&
                              `${s.duplicatesDropped.toLocaleString()} ${
                                s.duplicatesDropped === 1 ? 'duplicate' : 'duplicates'
                              } ignored`
                          ]
                            .filter(Boolean)
                            .join('. ')}
                        </p>
                      )}
                      <p className="list-small list-file" title={s.fileName}>
                        {s.fileName}
                      </p>
                    </div>
                    <div className="list-actions">
                      {delta && (
                        <button
                          title="Compare with the list before it"
                          aria-label={`Compare ${formatDay(s.loadedAt)} with the list before it`}
                          onClick={() => onCompare(index)}
                        >
                          Compare
                        </button>
                      )}
                      {!demo &&
                        (confirmId === s.id ? (
                          <button
                            className="danger"
                            onClick={() => {
                              setConfirmId(null)
                              onDelete(s.id)
                            }}
                          >
                            Delete for good
                          </button>
                        ) : (
                          <button
                            className="icon-button"
                            title="Delete this list"
                            aria-label={`Delete the list from ${formatDay(s.loadedAt)}`}
                            onClick={() => setConfirmId(s.id)}
                          >
                            <TrashIcon />
                          </button>
                        ))}
                    </div>
                  </li>
                )
              })}
          </ol>
        )}

        <footer className="sheet-footer">
          <p className="privacy">
            <LockIcon />
            {demo
              ? 'These lists are made up and are not saved.'
              : 'Kept in this browser only. To move them to another one, export them and add that file there.'}
          </p>
          {snapshots.length > 0 && !demo && (
            <button disabled={busy} onClick={onExport}>
              <DownloadIcon />
              Export history
            </button>
          )}
        </footer>
      </div>
    </dialog>
  )
}

export default ListsSheet

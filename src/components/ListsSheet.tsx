import { useEffect, useState, type JSX } from 'react'
import type { Snapshot } from '@shared/types'
import type { Delta } from '@shared/trend'
import { formatDay } from '@shared/dates'
import { isPhone } from '../device'
import { DownloadIcon, LockIcon, PhoneIcon, TrashIcon } from './icons'
import Sheet from './Sheet'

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
  /** Copying to or from another device; which of the two is offered first depends on this one. */
  onCopy: () => void
}

/** Every list you have added, newest first: what is in it, what changed, and a way to delete it. */
function ListsSheet({
  open,
  snapshots,
  deltas,
  demo,
  busy,
  onClose,
  onCompare,
  onDelete,
  onExport,
  onCopy
}: Props): JSX.Element {
  const [confirmId, setConfirmId] = useState<string | null>(null)

  // A question left unanswered withdraws itself.
  useEffect(() => {
    if (confirmId === null) return
    const timer = setTimeout(() => setConfirmId(null), 4000)
    return () => clearTimeout(timer)
  }, [confirmId])

  return (
    <Sheet open={open} onClose={onClose} title="Your lists" place="side">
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
            : 'Kept in this browser only.'}
        </p>
        {snapshots.length > 0 && !demo && (
          <div className="sheet-buttons">
            <button className="primary" disabled={busy} onClick={onCopy}>
              <PhoneIcon />
              {isPhone() ? 'Copy from your computer' : 'Copy to your phone'}
            </button>
            <button disabled={busy} onClick={onExport}>
              <DownloadIcon />
              Export history
            </button>
          </div>
        )}
      </footer>
    </Sheet>
  )
}

export default ListsSheet

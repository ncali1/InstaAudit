import { useMemo, useState, type JSX } from 'react'
import type { Slot, Snapshot } from '@shared/types'
import { compareLists } from '@shared/compare'
import { CloseIcon } from './icons'

interface Props {
  /** Oldest first. */
  snapshots: Snapshot[]
  aId: string | null
  bId: string | null
  onSelect: (slot: Slot, id: string) => void
  onSelectPair: (aId: string, bId: string) => void
  onDelete: (id: string) => void
}

export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

interface Delta {
  previousId: string
  gained: number
  lost: number
}

/** The snapshot history as a vertical timeline, newest at the top. The stretch between the two
 *  snapshots being compared is drawn in the accent colour along the line. */
function HistoryPanel({
  snapshots,
  aId,
  bId,
  onSelect,
  onSelectPair,
  onDelete
}: Props): JSX.Element {
  const [confirmId, setConfirmId] = useState<string | null>(null)

  /** What changed between each snapshot and the one before it. */
  const deltas = useMemo(() => {
    const map = new Map<string, Delta>()
    for (let i = 1; i < snapshots.length; i++) {
      const result = compareLists(snapshots[i - 1].accounts, snapshots[i].accounts)
      map.set(snapshots[i].id, {
        previousId: snapshots[i - 1].id,
        gained: result.added.length,
        lost: result.missing.length
      })
    }
    return map
  }, [snapshots])

  /** Indexes (oldest first) of the two ends of the compared range, if both are picked. */
  const range = useMemo(() => {
    const a = snapshots.findIndex((s) => s.id === aId)
    const b = snapshots.findIndex((s) => s.id === bId)
    return a === -1 || b === -1 ? null : [Math.min(a, b), Math.max(a, b)]
  }, [snapshots, aId, bId])

  const askDelete = (id: string): void => {
    if (confirmId === id) {
      setConfirmId(null)
      onDelete(id)
      return
    }
    setConfirmId(id)
    setTimeout(() => setConfirmId((current) => (current === id ? null : current)), 4000)
  }

  if (snapshots.length === 0) {
    return <p className="timeline-empty">No snapshots yet. Each list you add lands here.</p>
  }

  return (
    <ol className="timeline" aria-label="Snapshots, newest first">
      {snapshots
        .map((s, index) => ({ s, index }))
        .reverse()
        .map(({ s, index }) => {
          const delta = deltas.get(s.id)
          const hasIds = s.accounts.every((a) => a.id)
          const isA = s.id === aId
          const isB = s.id === bId
          // The line leaving this item downwards (towards older snapshots) is in range when this
          // item is above the range's lower end and at or below its upper end.
          const inRange = range !== null && index > range[0] && index <= range[1]
          const classes = [
            'timeline-item',
            isA || isB ? 'is-end' : '',
            inRange ? 'in-range' : ''
          ].join(' ')

          return (
            <li key={s.id} className={classes}>
              <span className="timeline-dot" aria-hidden="true" />
              <div className="timeline-body">
                <div className="timeline-top">
                  <span className="timeline-date">{formatDay(s.loadedAt)}</span>
                  <span className="slot-toggle" role="group" aria-label="Compare as">
                    <button
                      className={isA ? 'active' : ''}
                      aria-pressed={isA}
                      title="Use as A, the older list"
                      onClick={() => onSelect('a', s.id)}
                    >
                      A
                    </button>
                    <button
                      className={isB ? 'active' : ''}
                      aria-pressed={isB}
                      title="Use as B, the newer list"
                      onClick={() => onSelect('b', s.id)}
                    >
                      B
                    </button>
                  </span>
                </div>
                <p className="timeline-meta">
                  {s.accounts.length.toLocaleString()} accounts
                  {!hasIds && ' · no account ids'}
                  {s.duplicatesDropped > 0 && ` · ${s.duplicatesDropped} duplicates ignored`}
                </p>
                <p className="timeline-file" title={s.fileName}>
                  {s.fileName}
                </p>
                <div className="timeline-actions">
                  {delta ? (
                    <button
                      className="delta"
                      title="Compare with the snapshot before it"
                      onClick={() => onSelectPair(delta.previousId, s.id)}
                    >
                      <span className="gained">+{delta.gained.toLocaleString()}</span>
                      <span className="lost">−{delta.lost.toLocaleString()}</span>
                    </button>
                  ) : (
                    <span className="timeline-first">First snapshot</span>
                  )}
                  {confirmId === s.id ? (
                    <button className="danger" onClick={() => askDelete(s.id)}>
                      Delete?
                    </button>
                  ) : (
                    <button
                      className="icon-button delete-button"
                      title="Delete snapshot"
                      aria-label={`Delete snapshot from ${formatDay(s.loadedAt)}`}
                      onClick={() => askDelete(s.id)}
                    >
                      <CloseIcon />
                    </button>
                  )}
                </div>
              </div>
            </li>
          )
        })}
    </ol>
  )
}

export default HistoryPanel

import type { JSX } from 'react'

export type SeatKind = 'gone' | 'new' | 'renamed' | 'kept' | 'away'

const CHAIR = 'M4 18V8.5A5 5 0 0 1 9 3.5h2a5 5 0 0 1 5 5V18z'
const BODY = 'M3.2 18c0-6 1.8-7.6 6.8-7.6s6.8 1.6 6.8 7.6z'

/** One seat from the house, small enough to sit beside a word. The same shapes as the canvas
 *  draws, so the picture needs no separate legend to decode. */
function SeatKey({ kind }: { kind: SeatKind }): JSX.Element {
  return (
    <svg className={`seat-key is-${kind}`} viewBox="0 0 20 20" aria-hidden="true">
      {kind === 'gone' || kind === 'away' ? (
        <path d={CHAIR} />
      ) : (
        <>
          <circle cx="10" cy="5.4" r="3.9" />
          <path d={BODY} />
        </>
      )}
      {kind === 'renamed' && <rect className="tag" x="6.8" y="13.4" width="6.4" height="2.4" />}
    </svg>
  )
}

export default SeatKey

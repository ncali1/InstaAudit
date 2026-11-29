import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type JSX,
  type KeyboardEvent
} from 'react'
import type { Snapshot } from '@shared/types'
import { buildTrend, plotWidthFor, trendColumns, type Delta } from '@shared/trend'
import { formatDay } from './HistoryPanel'

/** The narrowest a snapshot's hit area may be on touch. */
const TOUCH_TARGET = 44

/** Brings a column and its tooltip clear of the scroller's edges. Not done on focus: a press
 *  focuses, and moving the column under it would lose the click. */
function reveal(column: HTMLElement): void {
  column.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

interface Props {
  /** Oldest first. */
  snapshots: Snapshot[]
  deltas: Map<string, Delta>
  aId: string | null
  bId: string | null
  onSelectPair: (aId: string, bId: string) => void
}

/** Account count across every snapshot, with what each one gained and lost underneath. The line
 *  is an SVG stretched to the card (with a stroke that does not stretch); dots, bars and hit
 *  areas are HTML placed by percentage on top. It is a reading aid, so nothing in it animates.
 *
 *  Each snapshot is a full-height button, so the pointer never has to land on a dot. Only one is
 *  in the tab order; Left and Right move between them. On touch, a history too long to give each
 *  one a full target scrolls sideways. */
function TrendChart({ snapshots, deltas, aId, bId, onSelectPair }: Props): JSX.Element {
  const trend = useMemo(() => buildTrend(snapshots), [snapshots])
  const [hoverId, setHoverId] = useState<string | null>(null)
  /** The point with visible keyboard focus. Its details come back when the pointer leaves. */
  const [focusedId, setFocusedId] = useState<string | null>(null)
  /** The last point focused, which Tab returns to. */
  const [tabStopId, setTabStopId] = useState<string | null>(null)
  const activeId = hoverId ?? focusedId
  const columnRefs = useRef<(HTMLButtonElement | null)[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  const points = trend.points
  const columns = useMemo(() => trendColumns(points), [points])

  // Where it scrolls, open on the newest snapshot.
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [points])

  const latest = points[points.length - 1]
  const first = points[0]
  const change = latest && first ? latest.count - first.count : 0
  const active = points.find((p) => p.id === activeId)
  const activeDelta = active ? deltas.get(active.id) : undefined
  const biggest = Math.max(1, ...[...deltas.values()].map((d) => Math.max(d.gained, d.lost)))
  /** A bar can be no wider than the gap to its neighbour. */
  const step = points.length > 1 ? points[1].x - points[0].x : 100
  const tabStop = Math.max(
    0,
    points.findIndex((p) => p.id === (tabStopId ?? bId ?? latest?.id))
  )

  const onKey = (e: KeyboardEvent, index: number): void => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!move) return
    e.preventDefault()
    const next = columnRefs.current[index + move]
    next?.focus()
    if (next) reveal(next)
  }

  return (
    <section className="panel chart-card" aria-labelledby="chart-title">
      <header className="chart-header">
        <div>
          <h3 id="chart-title" className="panel-title">
            Followers over time
          </h3>
          <p className="chart-value">
            {latest ? latest.count.toLocaleString() : '—'}
            {points.length > 1 && (
              <span className={`chart-change ${change < 0 ? 'down' : change > 0 ? 'up' : ''}`}>
                {change > 0 ? '+' : change < 0 ? '−' : '±'}
                {Math.abs(change).toLocaleString()} since {formatDay(first.loadedAt)}
              </span>
            )}
          </p>
        </div>
        {points.length > 1 && (
          <p className="chart-keys meta">
            <span className="chart-key gained-key">Gained</span>
            <span className="chart-key lost-key">Lost</span>
          </p>
        )}
      </header>

      <div
        ref={scrollRef}
        className="chart-scroll"
        style={{ '--touch-width': `${plotWidthFor(points, TOUCH_TARGET)}px` } as CSSProperties}
      >
        <div className="chart-body" onPointerLeave={() => setHoverId(null)}>
          <div className="chart-plot">
            {trend.max > trend.min && (
              <>
                <span className="chart-grid" style={{ top: '14%' }}>
                  <span>{trend.max.toLocaleString()}</span>
                </span>
                <span className="chart-grid is-low" style={{ top: '86%' }}>
                  <span>{trend.min.toLocaleString()}</span>
                </span>
              </>
            )}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" className="chart-fill-top" />
                  <stop offset="1" className="chart-fill-bottom" />
                </linearGradient>
              </defs>
              <path className="chart-area" d={trend.area} fill="url(#trend-fill)" />
              <path className="chart-line" d={trend.line} vectorEffect="non-scaling-stroke" />
            </svg>
            {points.map((p) => {
              const slot = p.id === aId ? 'A' : p.id === bId ? 'B' : null
              return (
                <span
                  key={p.id}
                  className={`chart-dot${slot ? ' is-slot' : ''}${p.id === activeId ? ' is-active' : ''}`}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  aria-hidden="true"
                >
                  {slot && <span className="chart-dot-label">{slot}</span>}
                </span>
              )
            })}
          </div>

          {points.length > 1 && (
            <div className="chart-bars" aria-hidden="true">
              {points.map((p) => {
                const delta = deltas.get(p.id)
                if (!delta) return null
                return (
                  <span
                    key={p.id}
                    className="chart-bar"
                    style={{ left: `${p.x}%`, width: `min(14px, ${step * 0.6}%)` }}
                  >
                    <span
                      className="bar-up"
                      style={{ '--bar': delta.gained / biggest } as CSSProperties}
                    />
                    <span
                      className="bar-down"
                      style={{ '--bar': delta.lost / biggest } as CSSProperties}
                    />
                  </span>
                )
              })}
            </div>
          )}

          {active && (
            <>
              <span className="chart-crosshair" style={{ left: `${active.x}%` }} />
              <div
                className="tooltip chart-tooltip"
                style={{ left: `clamp(84px, ${active.x}%, calc(100% - 84px))` }}
              >
                <strong>{active.count.toLocaleString()} accounts</strong>
                <span>{formatDay(active.loadedAt)}</span>
                {activeDelta && (
                  <span>
                    +{activeDelta.gained.toLocaleString()} gained · −
                    {activeDelta.lost.toLocaleString()} lost
                  </span>
                )}
              </div>
            </>
          )}

          <div className="chart-columns" role="group" aria-label="Snapshots, oldest first">
            {points.map((p, i) => {
              const delta = deltas.get(p.id)
              return (
                <button
                  key={p.id}
                  ref={(el) => {
                    columnRefs.current[i] = el
                  }}
                  className="chart-column"
                  style={{
                    left: `${columns[i].left}%`,
                    width: `${columns[i].width}%`
                  }}
                  tabIndex={i === tabStop ? 0 : -1}
                  // Not `disabled`: the oldest snapshot still has a value to read on focus.
                  aria-disabled={!delta}
                  aria-label={
                    `${formatDay(p.loadedAt)}: ${p.count.toLocaleString()} accounts` +
                    (delta
                      ? `, ${delta.gained} gained, ${delta.lost} lost. Compare with the one before`
                      : ', first snapshot')
                  }
                  onPointerEnter={() => setHoverId(p.id)}
                  onFocus={(e) => {
                    setTabStopId(p.id)
                    if (!e.currentTarget.matches(':focus-visible')) return
                    // Moving by key takes over from a pointer left resting on the chart.
                    setHoverId(null)
                    setFocusedId(p.id)
                  }}
                  onBlur={() => {
                    setHoverId(null)
                    setFocusedId(null)
                  }}
                  onKeyDown={(e) => onKey(e, i)}
                  onClick={(e) => {
                    reveal(e.currentTarget)
                    // A finger has already left by now, so a tap shows the point's details here.
                    setHoverId(p.id)
                    if (delta) onSelectPair(delta.previousId, p.id)
                  }}
                />
              )
            })}
          </div>
        </div>

        {first && latest && (
          <div className="chart-axis meta" aria-hidden="true">
            <span>{formatDay(first.loadedAt)}</span>
            {points.length > 1 && <span className="chart-hint">Select a point to compare it</span>}
            {points.length > 1 && <span>{formatDay(latest.loadedAt)}</span>}
          </div>
        )}
      </div>
    </section>
  )
}

export default TrendChart

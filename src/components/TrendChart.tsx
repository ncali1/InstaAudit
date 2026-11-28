import { useMemo, type CSSProperties, type JSX } from 'react'
import type { Snapshot } from '@shared/types'
import { buildTrend } from '@shared/trend'
import { formatDay } from './HistoryPanel'

interface Props {
  /** Oldest first. */
  snapshots: Snapshot[]
  aId: string | null
  bId: string | null
}

/** Account count across every snapshot. The line and its fill are an SVG stretched to the card
 *  (with a stroke that does not stretch); the dots are HTML placed by percentage on top, so they
 *  stay round at any width. It is a reading aid, so nothing in it animates. */
function TrendChart({ snapshots, aId, bId }: Props): JSX.Element {
  const trend = useMemo(() => buildTrend(snapshots), [snapshots])
  const latest = trend.points[trend.points.length - 1]
  const first = trend.points[0]
  const change = latest && first ? latest.count - first.count : 0

  const summary = trend.points
    .map((p) => `${p.count.toLocaleString()} on ${formatDay(p.loadedAt)}`)
    .join(', ')

  return (
    <section className="chart-card" aria-labelledby="chart-title">
      <header className="chart-header">
        <div>
          <h3 id="chart-title" className="chart-title">
            Followers over time
          </h3>
          <p className="chart-value">
            {latest ? latest.count.toLocaleString() : '—'}
            {trend.points.length > 1 && (
              <span className={`chart-change ${change < 0 ? 'down' : change > 0 ? 'up' : ''}`}>
                {change > 0 ? '+' : change < 0 ? '−' : '±'}
                {Math.abs(change).toLocaleString()} since {formatDay(first.loadedAt)}
              </span>
            )}
          </p>
        </div>
        {trend.points.length > 1 && (
          <p className="chart-range meta">
            {trend.min.toLocaleString()} – {trend.max.toLocaleString()}
          </p>
        )}
      </header>

      <div className="chart-plot" role="img" aria-label={`Followers over time: ${summary}`}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className="chart-area" d={trend.area} />
          <path className="chart-line" d={trend.line} vectorEffect="non-scaling-stroke" />
        </svg>
        {trend.points.map((p) => {
          const slot = p.id === aId ? 'A' : p.id === bId ? 'B' : null
          return (
            <span
              key={p.id}
              className={`chart-dot${slot ? ' is-slot' : ''}`}
              style={{ left: `${p.x}%`, top: `${p.y}%` } as CSSProperties}
              aria-hidden="true"
            >
              {slot && <span className="chart-dot-label">{slot}</span>}
            </span>
          )
        })}
      </div>

      {first && latest && (
        <div className="chart-axis meta" aria-hidden="true">
          <span>{formatDay(first.loadedAt)}</span>
          {trend.points.length > 1 && <span>{formatDay(latest.loadedAt)}</span>}
        </div>
      )}
    </section>
  )
}

export default TrendChart

import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type KeyboardEvent
} from 'react'
import type { Snapshot } from '@shared/types'
import { buildTrend, type Delta } from '@shared/trend'
import { formatDay } from './HistoryPanel'

interface Props {
  /** Oldest first. */
  snapshots: Snapshot[]
  deltas: Map<string, Delta>
  aId: string | null
  bId: string | null
  onSelectPair: (aId: string, bId: string) => void
}

/** Drawing constants, in CSS pixels. The map is drawn at its real size rather than stretched, so
 *  its 45° bends stay 45°. */
const HEIGHT = 196
const PAD_X = 52
/** The narrowest gap between two stations: wide enough for their labels and a touch target. */
const MIN_STEP = 112
const LINE_TOP = 64
/** How far the line may climb or fall between the highest and lowest count. Kept under half the
 *  narrowest step so every bend has a flat run either side of its diagonal. */
const BAND = 56
const COUNT_Y = 22
const DATE_Y = HEIGHT - 14
const BRANCH = 16

interface Station {
  id: string
  loadedAt: string
  count: number
  x: number
  y: number
}

function shortDay(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** One leg of the line: level, then a 45° diagonal for the change in height, then level again,
 *  with the diagonal centred in the gap, as a transit diagram draws a bend. */
function leg(from: Station, to: Station): string {
  const dy = to.y - from.y
  const run = to.x - from.x
  const flat = Math.max(0, (run - Math.abs(dy)) / 2)
  return `L${from.x + flat} ${from.y} L${to.x - flat} ${to.y} L${to.x} ${to.y}`
}

function linePath(stations: Station[]): string {
  if (stations.length === 0) return ''
  let d = `M${stations[0].x} ${stations[0].y}`
  for (let i = 1; i < stations.length; i++) d += ' ' + leg(stations[i - 1], stations[i])
  return d
}

/** Your follower count as a metro line. Each snapshot is a station; the line bends up or down at
 *  45° when the count rises or falls, and at every station a green branch climbs off for who
 *  joined and a scarlet one drops away for who left. The stretch between the two snapshots being
 *  compared burns bright and traces itself in from A to B whenever the pair changes.
 *
 *  Each station is a full-height button, so the pointer never has to land on the dot. Only one
 *  is in the tab order; Left and Right move between them. A long history scrolls sideways. */
function RouteMap({ snapshots, deltas, aId, bId, onSelectPair }: Props): JSX.Element {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [available, setAvailable] = useState(0)
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [tabStopId, setTabStopId] = useState<string | null>(null)
  const columnRefs = useRef<(HTMLButtonElement | null)[]>([])

  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const measure = (): void => setAvailable(el.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const trend = useMemo(() => buildTrend(snapshots), [snapshots])
  const single = snapshots.length === 1
  /** One station alone gets a planned extension to a ghost stop, so it still reads as a line. */
  const slots = single ? 2 : snapshots.length
  const width = Math.max(available, PAD_X * 2 + (slots - 1) * MIN_STEP)
  /** A lone station's planned extension runs a short way, not the whole width. */
  const step = single ? 2 * MIN_STEP : (width - PAD_X * 2) / (slots - 1)

  const stations: Station[] = useMemo(
    () =>
      trend.points.map((p, i) => ({
        id: p.id,
        loadedAt: p.loadedAt,
        count: p.count,
        x: PAD_X + i * step,
        // trend's y runs 14–86 on a 0–100 plot; map that band onto the line's band.
        y: LINE_TOP + ((p.y - 14) / 72) * BAND
      })),
    [trend, step]
  )

  const ia = stations.findIndex((s) => s.id === aId)
  const ib = stations.findIndex((s) => s.id === bId)

  /** Which edges have more line beyond them, so the scroller can fade there. */
  const [edges, setEdges] = useState({ left: false, right: false })
  const updateEdges = (): void => {
    const el = scrollRef.current
    if (!el) return
    const left = el.scrollLeft > 2
    const right = el.scrollLeft < el.scrollWidth - el.clientWidth - 2
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }))
  }

  // When the history is wider than the screen, keep the compared pair in view: centre the
  // stretch between A and B, or open on the newest station when nothing is picked.
  const pairCentre =
    ia !== -1 && ib !== -1 ? (stations[ia].x + stations[ib].x) / 2 : stations[stations.length - 1]?.x
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el || pairCentre === undefined) return
    const target = Math.max(0, Math.min(pairCentre - el.clientWidth / 2, el.scrollWidth - el.clientWidth))
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: target, behavior: smooth && el.dataset.ready ? 'smooth' : 'auto' })
    el.dataset.ready = '1'
    updateEdges()
  }, [pairCentre, width])
  const range = ia === -1 || ib === -1 ? null : ([Math.min(ia, ib), Math.max(ia, ib)] as const)
  const selected = range ? linePath(stations.slice(range[0], range[1] + 1)) : ''

  const activeId = hoverId ?? focusedId
  const active = stations.find((s) => s.id === activeId)
  const activeDelta = active ? deltas.get(active.id) : undefined
  const latest = stations[stations.length - 1]
  const first = stations[0]
  const change = latest && first ? latest.count - first.count : 0
  const tabStop = Math.max(
    0,
    stations.findIndex((s) => s.id === (tabStopId ?? bId ?? latest?.id))
  )

  const onKey = (e: KeyboardEvent, index: number): void => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!move) return
    e.preventDefault()
    const next = columnRefs.current[index + move]
    next?.focus()
    next?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  return (
    <section className="panel route" aria-labelledby="route-title">
      <header className="route-header">
        <div>
          <h2 id="route-title" className="sign-label">
            Your follower line
          </h2>
          <p className="route-value">
            {latest ? latest.count.toLocaleString() : '—'}
            <span className="route-unit">followers</span>
            {stations.length > 1 && (
              <span className={`route-change ${change < 0 ? 'down' : change > 0 ? 'up' : ''}`}>
                {change > 0 ? '+' : change < 0 ? '−' : '±'}
                {Math.abs(change).toLocaleString()} since {formatDay(first.loadedAt)}
              </span>
            )}
          </p>
        </div>
        {stations.length > 1 && (
          <p className="route-keys">
            <span className="route-key key-new">New</span>
            <span className="route-key key-left">Left</span>
            <span className="route-hint">Pick a station to compare it with the one before</span>
          </p>
        )}
      </header>

      <div
        ref={scrollRef}
        className={`route-scroll${edges.left ? ' fade-l' : ''}${edges.right ? ' fade-r' : ''}`}
        onScroll={updateEdges}
      >
        <div
          className="route-body"
          style={{ width, height: HEIGHT }}
          onPointerLeave={() => setHoverId(null)}
        >
          <svg
            className="route-svg"
            width={width}
            height={HEIGHT}
            viewBox={`0 0 ${width} ${HEIGHT}`}
            aria-hidden="true"
          >
            {single && first && (
              <path
                className="route-planned"
                d={`M${first.x} ${first.y} H${PAD_X + step}`}
              />
            )}
            <path className="route-line" d={linePath(stations)} />
            {selected && (
              // Keyed by the pair, so the trace replays whenever the pair changes.
              <path
                key={`${aId}:${bId}`}
                className="route-selected"
                d={selected}
                pathLength={1}
              />
            )}

            {stations.map((s) => {
              const delta = deltas.get(s.id)
              if (!delta) return null
              const inPair = range !== null && stations.indexOf(s) === range[1]
              return (
                <g key={s.id} className={`route-branches${inPair ? ' in-pair' : ''}`}>
                  {delta.gained > 0 && (
                    <>
                      <path
                        className="branch branch-new"
                        pathLength={1}
                        d={`M${s.x} ${s.y} l${-BRANCH} ${-BRANCH} h-6`}
                      />
                      <text
                        className="branch-label label-new"
                        x={s.x - BRANCH - 10}
                        y={s.y - BRANCH + 4}
                        textAnchor="end"
                      >
                        +{delta.gained.toLocaleString()}
                      </text>
                    </>
                  )}
                  {delta.lost > 0 && (
                    <>
                      <path
                        className="branch branch-left"
                        pathLength={1}
                        d={`M${s.x} ${s.y} l${-BRANCH} ${BRANCH} h-6`}
                      />
                      <text
                        className="branch-label label-left"
                        x={s.x - BRANCH - 10}
                        y={s.y + BRANCH + 4}
                        textAnchor="end"
                      >
                        −{delta.lost.toLocaleString()}
                      </text>
                    </>
                  )}
                </g>
              )
            })}

            {single && first && (
              <>
                <circle className="station ghost" cx={PAD_X + step} cy={first.y} r={6} />
                <text className="station-date ghost-label" x={PAD_X + step} y={DATE_Y}>
                  Next list
                </text>
              </>
            )}

            {stations.map((s, i) => {
              const slot = s.id === aId ? 'A' : s.id === bId ? 'B' : null
              const inRange = range !== null && i >= range[0] && i <= range[1]
              return (
                <g
                  key={s.id}
                  className={`stop${slot ? ' is-slot' : ''}${inRange ? ' in-range' : ''}${
                    s.id === activeId ? ' is-active' : ''
                  }`}
                >
                  <text className="station-count" x={s.x} y={COUNT_Y}>
                    {s.count.toLocaleString()}
                  </text>
                  {slot ? (
                    <>
                      <circle className="station interchange" cx={s.x} cy={s.y} r={11} />
                      <text className="station-slot" x={s.x} y={s.y + 4}>
                        {slot}
                      </text>
                    </>
                  ) : (
                    <circle className="station" cx={s.x} cy={s.y} r={5.5} />
                  )}
                  <text className="station-date" x={s.x} y={DATE_Y}>
                    {shortDay(s.loadedAt)}
                  </text>
                </g>
              )
            })}
          </svg>

          {active && (
            <div
              className="tooltip route-tooltip"
              // Beside the station, on whichever side has room, so it never covers the line
              // it describes or falls off the bottom of the map.
              style={
                active.x > width / 2
                  ? { right: width - active.x + 26, top: 36 }
                  : { left: active.x + 26, top: 36 }
              }
            >
              <strong>{active.count.toLocaleString()} followers</strong>
              <span>{formatDay(active.loadedAt)}</span>
              {activeDelta ? (
                <span>
                  <span className="tip-new">+{activeDelta.gained.toLocaleString()} new</span> ·{' '}
                  <span className="tip-left">−{activeDelta.lost.toLocaleString()} left</span>
                </span>
              ) : (
                <span>First station</span>
              )}
            </div>
          )}

          <div className="route-columns" role="group" aria-label="Snapshots, oldest first">
            {stations.map((s, i) => {
              const delta = deltas.get(s.id)
              const left = i === 0 ? 0 : (stations[i - 1].x + s.x) / 2
              const right = i === stations.length - 1 ? width : (s.x + stations[i + 1].x) / 2
              return (
                <button
                  key={s.id}
                  ref={(el) => {
                    columnRefs.current[i] = el
                  }}
                  className="route-column"
                  style={{ left, width: right - left }}
                  tabIndex={i === tabStop ? 0 : -1}
                  // Not `disabled`: the oldest station still has a value to read on focus.
                  aria-disabled={!delta}
                  aria-label={
                    `${formatDay(s.loadedAt)}: ${s.count.toLocaleString()} followers` +
                    (delta
                      ? `, ${delta.gained} new, ${delta.lost} left. Compare with the one before`
                      : ', first snapshot')
                  }
                  onPointerEnter={() => setHoverId(s.id)}
                  onFocus={(e) => {
                    setTabStopId(s.id)
                    if (!e.currentTarget.matches(':focus-visible')) return
                    setHoverId(null)
                    setFocusedId(s.id)
                  }}
                  onBlur={() => {
                    setHoverId(null)
                    setFocusedId(null)
                  }}
                  onKeyDown={(e) => onKey(e, i)}
                  onClick={() => {
                    // The scroller then centres the new pair on its own.
                    setHoverId(s.id)
                    if (delta) onSelectPair(delta.previousId, s.id)
                  }}
                />
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

export default RouteMap

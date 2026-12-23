import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode
} from 'react'
import type { Snapshot } from '@shared/types'
import { formatDay } from '@shared/dates'
import { buildTrend, type Delta } from '@shared/trend'

interface Props {
  /** Oldest first, at least two. */
  snapshots: Snapshot[]
  deltas: Map<string, Delta>
  aIndex: number
  bIndex: number
  onChange: (aIndex: number, bIndex: number) => void
  /** Goes between the two dates. */
  children?: ReactNode
}

/** Drawing constants, in CSS pixels. The follower count has a strip of its own above the
 *  comings and goings: they are different measures, so they never share a scale. */
const PAD = 26
const COUNT_TOP = 8
const COUNT_HEIGHT = 26
const BASE = 66
const REACH = 22
const HEIGHT = 96

type End = 'a' | 'b'

/** Every list you have added, left to right, with a handle on each end of the stretch being
 *  compared. Dragging one across the lists empties and fills the house as it goes.
 *
 *  Each handle is a slider for the keyboard: arrows move it one list, Home and End all the way. */
function Timeline({
  snapshots,
  deltas,
  aIndex,
  bIndex,
  onChange,
  children
}: Props): JSX.Element {
  const trackRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [dragging, setDragging] = useState<End | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const last = snapshots.length - 1

  useLayoutEffect(() => {
    const el = trackRef.current
    if (!el) return
    const measure = (): void => setWidth(el.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const step = Math.max(0, width - 2 * PAD) / last
  const x = (i: number): number => PAD + i * step
  const trend = useMemo(() => buildTrend(snapshots), [snapshots])
  const countY = (i: number): number =>
    COUNT_TOP + ((trend.points[i].y - 14) / 72) * COUNT_HEIGHT
  const tallest = useMemo(
    () => Math.max(1, ...[...deltas.values()].map((d) => Math.max(d.gained, d.lost))),
    [deltas]
  )
  const bar = Math.max(1.5, Math.min(26, step * 0.42))
  /** Any change at all stays visible beside a much bigger one. */
  const tall = (n: number): number => (n === 0 ? 0 : Math.max(2.5, (n / tallest) * REACH))

  const move = (end: End, to: number): void => {
    // The two ends can meet but not cross: a comparison always runs from older to newer.
    if (end === 'a') {
      const next = Math.min(Math.max(0, to), bIndex - 1)
      if (next !== aIndex) onChange(next, bIndex)
    } else {
      const next = Math.max(Math.min(last, to), aIndex + 1)
      if (next !== bIndex) onChange(aIndex, next)
    }
  }

  const indexAt = (e: PointerEvent): number => {
    const box = trackRef.current?.getBoundingClientRect()
    if (!box || step === 0) return 0
    return Math.min(last, Math.max(0, Math.round((e.clientX - box.left - PAD) / step)))
  }

  const onKey = (end: End) => (e: KeyboardEvent) => {
    const at = end === 'a' ? aIndex : bIndex
    const to = {
      ArrowLeft: at - 1,
      ArrowDown: at - 1,
      ArrowRight: at + 1,
      ArrowUp: at + 1,
      Home: 0,
      End: last
    }[e.key]
    if (to === undefined) return
    e.preventDefault()
    move(end, to)
  }

  const tip = dragging === null ? hover : null
  const tipDelta = tip === null ? undefined : deltas.get(snapshots[tip].id)

  const handle = (end: End): JSX.Element => {
    const at = end === 'a' ? aIndex : bIndex
    const s = snapshots[at]
    return (
      <div
        className={`handle handle-${end}${dragging === end ? ' is-dragging' : ''}`}
        role="slider"
        tabIndex={0}
        aria-label={end === 'a' ? 'Compare from' : 'Compare to'}
        aria-valuemin={end === 'a' ? 0 : aIndex + 1}
        aria-valuemax={end === 'a' ? bIndex - 1 : last}
        aria-valuenow={at}
        aria-valuetext={`${formatDay(s.loadedAt)}, ${s.accounts.length.toLocaleString()} followers`}
        style={{ transform: `translateX(${x(at)}px)` }}
        onKeyDown={onKey(end)}
      >
        <span className="handle-grip" />
      </div>
    )
  }

  const end = (at: number): JSX.Element => (
    <p className="end">
      <strong>{formatDay(snapshots[at].loadedAt)}</strong>
      <span>{snapshots[at].accounts.length.toLocaleString()} followers</span>
    </p>
  )

  const isLatest = aIndex === last - 1 && bIndex === last
  const isAll = aIndex === 0 && bIndex === last

  return (
    <section className="timeline" aria-labelledby="timeline-title">
      <header className="timeline-header">
        <h2 id="timeline-title">Drag either end to compare other lists</h2>
        {last > 1 && (
          <div className="presets">
            <button aria-pressed={isLatest} onClick={() => onChange(last - 1, last)}>
              Last two
            </button>
            <button aria-pressed={isAll} onClick={() => onChange(0, last)}>
              Since the first
            </button>
          </div>
        )}
      </header>

      <div
        ref={trackRef}
        className={`track${dragging ? ' is-dragging' : ''}`}
        style={{ height: HEIGHT }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          const at = indexAt(e)
          const point = e.clientX - e.currentTarget.getBoundingClientRect().left
          const end: End =
            Math.abs(point - x(aIndex)) < Math.abs(point - x(bIndex)) ? 'a' : 'b'
          e.currentTarget.setPointerCapture(e.pointerId)
          setDragging(end)
          move(end, at)
        }}
        onPointerMove={(e) => {
          const at = indexAt(e)
          if (dragging) move(dragging, at)
          else if (e.pointerType === 'mouse') setHover(at)
        }}
        onPointerUp={() => setDragging(null)}
        onPointerCancel={() => setDragging(null)}
        onPointerLeave={() => setHover(null)}
      >
        {width > 0 && (
          <>
            <span
              className="track-range"
              style={{ left: x(aIndex), width: x(bIndex) - x(aIndex) }}
            />
            <svg width={width} height={HEIGHT} aria-hidden="true">
              <path
                className="track-count"
                d={trend.points.map((_, i) => `${i ? 'L' : 'M'}${x(i)} ${countY(i)}`).join(' ')}
              />
              <path className="track-base" d={`M${PAD} ${BASE} H${width - PAD}`} />
              {snapshots.map((s, i) => {
                const delta = deltas.get(s.id)
                const inside = i > aIndex && i <= bIndex
                // People come and go between two lists, so that is where their bars stand.
                const barX = x(i - 0.5) - bar / 2
                return (
                  <g key={s.id} className={inside ? 'is-inside' : undefined}>
                    <circle className="track-dot" cx={x(i)} cy={countY(i)} r={step < 14 ? 0 : 3} />
                    {delta && delta.gained > 0 && (
                      <rect
                        className="track-new"
                        x={barX}
                        y={BASE - 1 - tall(delta.gained)}
                        width={bar}
                        height={tall(delta.gained)}
                        rx={Math.min(4, bar / 3)}
                      />
                    )}
                    {delta && delta.lost > 0 && (
                      <rect
                        className="track-gone"
                        x={barX}
                        y={BASE + 1}
                        width={bar}
                        height={tall(delta.lost)}
                        rx={Math.min(4, bar / 3)}
                      />
                    )}
                  </g>
                )
              })}
            </svg>
            {handle('a')}
            {handle('b')}
            {tip !== null && (
              <div
                className="track-tip"
                style={{ left: Math.min(Math.max(x(tip), 96), Math.max(96, width - 96)) }}
              >
                <strong>{formatDay(snapshots[tip].loadedAt)}</strong>
                <span>{snapshots[tip].accounts.length.toLocaleString()} followers</span>
                {tipDelta ? (
                  <span>
                    {tipDelta.lost.toLocaleString()} gone, {tipDelta.gained.toLocaleString()} new
                  </span>
                ) : (
                  <span>Your first list</span>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className="ends">
        {end(aIndex)}
        {children}
        {end(bIndex)}
      </div>
    </section>
  )
}

export default Timeline

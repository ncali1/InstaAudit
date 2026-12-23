import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type JSX,
  type PointerEvent,
  type ReactNode,
  type Ref
} from 'react'
import { HousePainter } from './housePainter'

export interface HouseHandle {
  /** Puts the light on one seat, or takes it off. Never re-renders, so a list can call it on
   *  every row the pointer crosses. */
  spotlight: (seat: number | null) => void
}

interface Props {
  ref?: Ref<HouseHandle>
  /** How many seats the oldest list filled. They sit in front of the rail. */
  opening: number
  /** One state per seat, in seat order. */
  states: Uint8Array
  /** Shown first when the house appears: the older audience, before anyone left. */
  arriving?: Uint8Array | null
  /** 1 for each seat that matches the filter; the rest go dark. */
  lit?: Uint8Array | null
  /** What the picture shows, in words. */
  label: string
  /** The name plate of a seat. Without it the house can only be looked at. */
  plate?: (seat: number, pinned: boolean) => ReactNode
  onPick?: (seat: number) => void
}

const wantsStill = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Everyone who ever followed you, each in a seat of their own, seen from the stage. */
function House({
  ref,
  opening,
  states,
  arriving = null,
  lit = null,
  label,
  plate,
  onPick
}: Props): JSX.Element {
  const frameRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const painterRef = useRef<HousePainter | null>(null)
  /** What the house shows on arrival. Read once: later changes go straight to their states. */
  const arrivingRef = useRef(arriving)
  const [stage, setStage] = useState<{ x: number; y: number } | null>(null)
  const [shown, setShown] = useState<{ seat: number; pinned: boolean } | null>(null)

  useLayoutEffect(() => {
    const frame = frameRef.current
    const canvas = canvasRef.current
    if (!frame || !canvas) return
    const painter = new HousePainter(canvas, (house) => setStage(house.stage))
    painterRef.current = painter
    const measure = (): void => painter.resize(frame.clientWidth, frame.clientHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    return () => {
      observer.disconnect()
      painter.destroy()
      painterRef.current = null
    }
  }, [])

  const firstRef = useRef(true)
  useLayoutEffect(() => {
    const painter = painterRef.current
    if (!painter) return
    painter.setAudience(opening, states.length)
    painter.show(states, firstRef.current ? (arrivingRef.current ?? states) : null, wantsStill())
    firstRef.current = false
    // A strict-mode remount builds a new painter, which has to make its entrance again.
    return () => {
      if (!painterRef.current) firstRef.current = true
    }
  }, [opening, states])

  // A name plate belongs to the seats it was opened on.
  const [platedStates, setPlatedStates] = useState(states)
  if (platedStates !== states) {
    setPlatedStates(states)
    setShown(null)
  }

  useEffect(() => painterRef.current?.setLit(lit), [lit])
  useEffect(() => painterRef.current?.spotlight(shown?.seat ?? null), [shown])
  useImperativeHandle(ref, () => ({
    spotlight: (seat) => painterRef.current?.spotlight(seat)
  }))

  useEffect(() => {
    if (!shown?.pinned) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setShown(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shown])

  const seatUnder = (e: PointerEvent): number | null => {
    const box = canvasRef.current?.getBoundingClientRect()
    if (!box) return null
    return painterRef.current?.seatAt(e.clientX - box.left, e.clientY - box.top) ?? null
  }
  const look = (e: PointerEvent): void => {
    if (!plate || shown?.pinned) return
    const seat = seatUnder(e)
    if (seat !== (shown?.seat ?? null)) setShown(seat === null ? null : { seat, pinned: false })
  }

  const place = shown ? painterRef.current?.placeOf(shown.seat) : undefined
  const width = frameRef.current?.clientWidth ?? 0
  /** The plate hangs above its seat, or below it when there is no room, and never off an edge. */
  const above = (place?.y ?? 0) > 110
  const plateX = place ? Math.min(Math.max(place.x, 122), Math.max(122, width - 122)) : 0

  return (
    <div ref={frameRef} className="house">
      {stage && (
        // The stage light, behind the seats. It is not on the canvas, whose edges would cut it off.
        <span className="house-light" style={{ left: stage.x, top: stage.y }} aria-hidden="true" />
      )}
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        className={shown ? 'on-seat' : undefined}
        onPointerMove={look}
        onPointerLeave={() => setShown((s) => (s?.pinned ? s : null))}
        onClick={(e) => {
          if (!plate) return
          const seat = seatUnder(e as unknown as PointerEvent)
          if (seat === null || (shown?.pinned && shown.seat === seat)) {
            setShown(null)
            return
          }
          setShown({ seat, pinned: true })
          onPick?.(seat)
        }}
      />
      {stage && (
        <span className="house-you" style={{ left: stage.x, top: stage.y }} aria-hidden="true">
          You
        </span>
      )}
      {plate && shown && place && (
        <div
          className={`plate${shown.pinned ? ' is-pinned' : ''}${above ? '' : ' is-below'}`}
          style={{ left: plateX, top: place.y }}
        >
          {plate(shown.seat, shown.pinned)}
        </div>
      )}
    </div>
  )
}

export default House

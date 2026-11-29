import { useEffect, useMemo, useRef, useState, type JSX, type MouseEvent } from 'react'
import type { CompareResult } from '@shared/types'
import {
  buildField,
  fitGrid,
  type Field,
  type FieldCell,
  type Grid,
  type SignalKind
} from '@shared/field'

type ChangeKind = Exclude<SignalKind, 'stayed'>

interface Props {
  result: CompareResult
  /** The list being read below; its dots carry a halo. Null lights every change equally. */
  active: ChangeKind | null
  onPick?: (kind: ChangeKind) => void
  /** Decoration only (the welcome screen): hidden from assistive tech, no tooltip. */
  decorative?: boolean
}

const LABEL: Record<SignalKind, string> = {
  stayed: 'In both lists',
  missing: 'Not in B',
  renamed: 'Renamed',
  added: 'New in B'
}

interface Spot {
  cell: FieldCell
  x: number
  y: number
}

const SWEEP_MS = 800

/** Each kind has its own shape as well as its own colour: a ring for gone (an empty seat), a
 *  diamond for renamed, a solid dot for new, a small dim dot for no change. */
function drawMark(
  ctx: CanvasRenderingContext2D,
  kind: SignalKind,
  x: number,
  y: number,
  size: number
): void {
  ctx.beginPath()
  if (kind === 'stayed') {
    ctx.arc(x, y, Math.max(0.7, size * 0.17), 0, Math.PI * 2)
    ctx.fill()
  } else if (kind === 'missing') {
    ctx.lineWidth = Math.max(1.2, size * 0.15)
    ctx.arc(x, y, size * 0.3, 0, Math.PI * 2)
    ctx.stroke()
  } else if (kind === 'renamed') {
    const r = size * 0.43
    ctx.moveTo(x, y - r)
    ctx.lineTo(x + r, y)
    ctx.lineTo(x, y + r)
    ctx.lineTo(x - r, y)
    ctx.fill()
  } else {
    ctx.arc(x, y, size * 0.36, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** The comparison as a field of dots, one per account. The list below holds the same accounts as
 *  text, so the canvas is a picture with a summary rather than a second set of controls. */
function SignalField({ result, active, onPick, decorative = false }: Props): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gridRef = useRef<Grid>({ cols: 0, rows: 0, size: 0 })
  const originRef = useRef({ x: 0, y: 0 })
  const sweptRef = useRef<CompareResult | null>(null)
  const activeRef = useRef(active)
  const redrawRef = useRef<() => void>(() => undefined)
  const [spot, setSpot] = useState<(Spot & { field: Field }) | null>(null)

  const field = useMemo(() => buildField(result), [result])
  /** A spot found on an earlier comparison's dots says nothing about these. */
  const hover = spot?.field === field ? spot : null

  // Kept apart from the drawing below, so a tab change redraws without restarting the sweep.
  useEffect(() => {
    activeRef.current = active
    redrawRef.current()
  }, [active])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let frame = 0

    const draw = (progress: number): void => {
      // A frame can land between React removing the canvas and this effect being cleaned up. A
      // detached canvas has no computed colours to draw with.
      if (!canvas.isConnected) return
      const { clientWidth: width, clientHeight: height } = canvas
      const ratio = window.devicePixelRatio || 1
      const [pixelWidth, pixelHeight] = [Math.round(width * ratio), Math.round(height * ratio)]
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, width, height)

      const activeKind = activeRef.current
      const styles = getComputedStyle(canvas)
      const colour: Record<SignalKind, string> = {
        stayed: styles.getPropertyValue('--dot'),
        missing: styles.getPropertyValue('--danger'),
        renamed: styles.getPropertyValue('--warn'),
        added: styles.getPropertyValue('--success')
      }
      const grid = fitGrid(field.cells.length, width, height)
      const origin = {
        x: (width - grid.cols * grid.size) / 2,
        y: (height - grid.rows * grid.size) / 2
      }
      gridRef.current = grid
      // Nothing to draw, or nowhere to draw it.
      if (grid.cols === 0) return
      originRef.current = origin

      const edge = width * progress
      field.cells.forEach((cell, i) => {
        const x = origin.x + ((i % grid.cols) + 0.5) * grid.size
        const y = origin.y + (Math.floor(i / grid.cols) + 0.5) * grid.size
        // Until the sweep reaches a dot it looks like any other account.
        const kind = x <= edge ? cell.kind : 'stayed'
        ctx.fillStyle = ctx.strokeStyle = colour[kind]
        if (kind !== 'stayed' && kind === activeKind) {
          ctx.globalAlpha = 0.2
          ctx.beginPath()
          ctx.arc(x, y, grid.size * 0.75, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalAlpha =
          kind === 'stayed' || activeKind === null || kind === activeKind ? 1 : 0.6
        drawMark(ctx, kind, x, y, grid.size)
        ctx.globalAlpha = 1
      })

      if (progress < 1) {
        const glow = ctx.createLinearGradient(edge - 70, 0, edge, 0)
        glow.addColorStop(0, 'transparent')
        glow.addColorStop(1, styles.getPropertyValue('--sweep'))
        ctx.fillStyle = glow
        ctx.fillRect(edge - 70, 0, 70, height)
      }
    }

    // The sweep explains what the field is, so it runs once per comparison. A tab change or a
    // resize joins a running sweep or redraws at once, and reduced motion goes straight to the
    // finished picture.
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let sweeping = sweptRef.current !== result && !still
    const start = performance.now()
    const step = (now: number): void => {
      const t = Math.min(1, Math.max(0, (now - start) / SWEEP_MS))
      draw(1 - (1 - t) ** 3)
      if (t < 1) {
        frame = requestAnimationFrame(step)
      } else {
        sweeping = false
        sweptRef.current = result
      }
    }
    if (sweeping) frame = requestAnimationFrame(step)
    else {
      sweptRef.current = result
      draw(1)
    }

    redrawRef.current = () => {
      if (!sweeping) draw(1)
    }
    const observer = new ResizeObserver(() => {
      redrawRef.current()
      setSpot(null)
    })
    observer.observe(canvas)
    return () => {
      redrawRef.current = () => undefined
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [field, result])

  const cellAt = (e: MouseEvent): Spot | null => {
    const box = e.currentTarget.getBoundingClientRect()
    const { cols, size } = gridRef.current
    if (size === 0) return null
    const col = Math.floor((e.clientX - box.left - originRef.current.x) / size)
    const row = Math.floor((e.clientY - box.top - originRef.current.y) / size)
    if (col < 0 || col >= cols || row < 0) return null
    const cell = field.cells[row * cols + col]
    if (!cell) return null
    return {
      cell,
      x: originRef.current.x + (col + 0.5) * size,
      y: originRef.current.y + row * size
    }
  }

  if (decorative) {
    return (
      <div className="field" aria-hidden="true">
        <canvas ref={canvasRef} />
      </div>
    )
  }

  const stayed = result.inBoth - result.renamed.length
  const summary =
    `${result.missing.length} not in B, ${result.renamed.length} renamed, ` +
    `${result.added.length} new in B, ${stayed} unchanged`
  const counts: [SignalKind, number][] = [
    ['missing', result.missing.length],
    ['renamed', result.renamed.length],
    ['added', result.added.length],
    ['stayed', stayed]
  ]

  return (
    <figure className="field-figure">
      <div className="field">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Every account in this comparison as a dot: ${summary}`}
          className={hover && hover.cell.kind !== 'stayed' ? 'is-pickable' : ''}
          onPointerMove={(e) => {
            const found = cellAt(e)
            setSpot(found && { ...found, field })
          }}
          onPointerLeave={() => setSpot(null)}
          // Not pointerup: a touch drag that happens to end on a dot is not a pick.
          onClick={(e) => {
            const kind = cellAt(e)?.cell.kind
            if (kind && kind !== 'stayed') onPick?.(kind)
          }}
        />
        {hover && (
          <div
            // Near the top there is no room above, so it drops under the pointer instead.
            className={`tooltip${hover.y < 64 ? ' is-below' : ''}`}
            style={{
              left: `clamp(88px, ${hover.x}px, calc(100% - 88px))`,
              top: hover.y
            }}
          >
            <strong>
              {hover.cell.handles.length > 0
                ? `@${hover.cell.handles[0]}`
                : `${hover.cell.count.toLocaleString()} ${hover.cell.count === 1 ? 'account' : 'accounts'}`}
              {hover.cell.handles.length > 1 && ` +${hover.cell.handles.length - 1}`}
            </strong>
            <span>{LABEL[hover.cell.kind]}</span>
          </div>
        )}
      </div>
      <figcaption className="field-legend">
        {counts.map(([kind, count]) => (
          <span key={kind} className="legend-item">
            <span className={`legend-mark ${kind}`} aria-hidden="true" />
            {LABEL[kind]} <b>{count.toLocaleString()}</b>
          </span>
        ))}
        <span className="legend-scale">
          {field.perDot === 1
            ? '1 dot = 1 account'
            : `1 dot = up to ${field.perDot.toLocaleString()} accounts`}
        </span>
      </figcaption>
    </figure>
  )
}

export default SignalField

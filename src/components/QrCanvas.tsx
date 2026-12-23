import { useEffect, useRef, type JSX } from 'react'
import type encodeQR from 'qr'

interface Props {
  encode: typeof encodeQR
  /** The text of the nth code. One code that stands still ignores n. */
  text: (n: number) => string
  /** Codes per second, or 0 for one that stands still. */
  rate: number
  label: string
}

/** The empty edge a reader needs around a code, in squares. */
const MARGIN = 4

/** Draws QR codes, one after another. */
function QrCanvas({ encode, text, rate, label }: Props): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const css = getComputedStyle(canvas)
    const light = css.getPropertyValue('--ink').trim()
    const dark = css.getPropertyValue('--house-deep').trim()

    const draw = (n: number): void => {
      const squares = encode(text(n), 'raw', { ecc: 'low', border: MARGIN })
      // Whole pixels per square, so every edge is sharp.
      const room = (canvas.parentElement?.clientWidth ?? 0) * devicePixelRatio
      const unit = Math.max(1, Math.floor(room / squares.length))
      const side = squares.length * unit
      if (canvas.width !== side) {
        canvas.width = canvas.height = side
        canvas.style.width = canvas.style.height = `${side / devicePixelRatio}px`
      }
      ctx.fillStyle = light
      ctx.fillRect(0, 0, side, side)
      ctx.fillStyle = dark
      ctx.beginPath()
      squares.forEach((row, y) =>
        row.forEach((on, x) => {
          if (on) ctx.rect(x * unit, y * unit, unit, unit)
        })
      )
      ctx.fill()
    }

    draw(0)
    if (rate === 0) return
    let frame = 0
    let shown = 0
    let due = performance.now() + 1000 / rate
    const tick = (now: number): void => {
      if (now >= due) {
        draw(++shown)
        // After a stall, carry on at the same pace rather than rushing to catch up.
        due = Math.max(due + 1000 / rate, now + 500 / rate)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [encode, text, rate])

  return (
    <div className="qr">
      <canvas ref={ref} role="img" aria-label={label} />
    </div>
  )
}

export default QrCanvas

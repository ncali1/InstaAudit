import { SeatState } from '@shared/seating'

/** The canvas can't read CSS variables cheaply on every frame, so the house's inks are read once
 *  from the page's own tokens. */
export interface Inks {
  kept: string
  gone: string
  fresh: string
  renamed: string
  ink: string
  faint: string
  ground: string
}

export function readInks(el: Element): Inks {
  const css = getComputedStyle(el)
  const token = (name: string): string => css.getPropertyValue(name).trim()
  return {
    kept: token('--kept'),
    gone: token('--gone'),
    fresh: token('--new'),
    renamed: token('--renamed'),
    ink: token('--ink'),
    faint: token('--ink-faint'),
    ground: token('--house')
  }
}

/** Below this seat size a head and shoulders turn to mush, so people become dots. */
const DETAIL = 8

/** The back of a chair: round at the top, square at the bottom. */
function chairPath(ctx: CanvasRenderingContext2D, w: number, h: number, top: number): void {
  const r = w * 0.36
  ctx.beginPath()
  ctx.moveTo(-w / 2, top + h)
  ctx.lineTo(-w / 2, top + r)
  ctx.arcTo(-w / 2, top, -w / 2 + r, top, r)
  ctx.lineTo(w / 2 - r, top)
  ctx.arcTo(w / 2, top, w / 2, top + r, r)
  ctx.lineTo(w / 2, top + h)
  ctx.closePath()
}

function person(ctx: CanvasRenderingContext2D, size: number, fill: string): void {
  ctx.fillStyle = fill
  if (size < DETAIL) {
    ctx.beginPath()
    ctx.arc(0, 0, size * 0.36, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  ctx.beginPath()
  ctx.arc(0, -size * 0.21, size * 0.205, 0, Math.PI * 2)
  ctx.fill()
  const w = size * 0.35
  ctx.beginPath()
  ctx.moveTo(-w, size * 0.42)
  ctx.bezierCurveTo(-w, size * 0.0, -w * 0.55, size * 0.05, 0, size * 0.05)
  ctx.bezierCurveTo(w * 0.55, size * 0.05, w, size * 0.0, w, size * 0.42)
  ctx.closePath()
  ctx.fill()
}

/** Draws one seat centred on the origin. Every state has a shape of its own as well as an ink:
 *  an empty chair, a person, a person with a name tag, a bare outline. */
export function drawSeat(
  ctx: CanvasRenderingContext2D,
  state: SeatState,
  size: number,
  inks: Inks
): void {
  switch (state) {
    case SeatState.Later:
      return
    case SeatState.Away: {
      ctx.strokeStyle = inks.faint
      ctx.globalAlpha *= 0.55
      ctx.lineWidth = Math.max(0.75, size * 0.05)
      if (size < DETAIL) {
        ctx.beginPath()
        ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2)
      } else {
        chairPath(ctx, size * 0.6, size * 0.62, -size * 0.2)
      }
      ctx.stroke()
      return
    }
    case SeatState.Gone: {
      // Never smaller than can be spotted in a crowd of thousands.
      const s = Math.max(size, 7)
      ctx.fillStyle = inks.gone
      chairPath(ctx, s * 0.74, s * 0.78, -s * 0.36)
      ctx.fill()
      if (s >= 12) {
        // The folded seat.
        ctx.fillStyle = inks.ground
        ctx.globalAlpha *= 0.55
        ctx.fillRect(-s * 0.26, s * 0.13, s * 0.52, Math.max(1, s * 0.06))
      }
      return
    }
    case SeatState.New:
      person(ctx, Math.max(size, 5), inks.fresh)
      return
    case SeatState.Renamed:
      person(ctx, Math.max(size, 5), inks.renamed)
      if (size >= 12) {
        ctx.fillStyle = inks.ground
        ctx.fillRect(-size * 0.17, size * 0.2, size * 0.34, size * 0.12)
      }
      return
    default:
      person(ctx, size, inks.kept)
  }
}

export function isPerson(state: SeatState): boolean {
  return state === SeatState.Kept || state === SeatState.New || state === SeatState.Renamed
}

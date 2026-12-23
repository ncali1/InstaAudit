import { layoutHouse, nearestPlace, type House, type Place } from '@shared/house'
import { SeatState } from '@shared/seating'
import { drawSeat, isPerson, readInks, type Inks } from './drawSeat'

/** How long one seat takes to change, and how far apart the first and last seats start. */
const SEAT_MS = 360
const ENTER_SPREAD = 720
const CHANGE_SPREAD = 320
/** The full house holds for a beat before anyone gets up. */
const HOLD_MS = 380
const SPOT_MS = 160

const easeOut = (t: number): number => 1 - (1 - t) ** 4
/** A steady pseudo-random 0-1 per seat, so people don't all move at once. */
const jitter = (i: number): number => ((Math.imul(i + 1, 2654435761) >>> 0) % 1000) / 1000

/** Draws the auditorium. It keeps its own clock and only runs while something is moving; React
 *  hands it new states and never re-renders for a frame. */
export class HousePainter {
  private readonly ctx: CanvasRenderingContext2D
  private readonly inks: Inks
  private house: House = layoutHouse(0, 0, 1, 1)
  private width = 0
  private height = 0
  private dpr = 1
  private opening = 0
  private total = 0
  private from: Uint8Array = new Uint8Array(0)
  private to: Uint8Array = new Uint8Array(0)
  private next: Uint8Array | null = null
  private startedAt = 0
  private spread = 0
  private entering = false
  private lit: Uint8Array | null = null
  private spot: number | null = null
  /** The seat being lit or let go, and how bright the light on it is now. */
  private spotShown: number | null = null
  private spotLevel = 0
  private lastFrame = 0
  private frame = 0
  private sprites = new Map<SeatState, HTMLCanvasElement>()

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onLayout: (house: House) => void
  ) {
    this.ctx = canvas.getContext('2d') as CanvasRenderingContext2D
    this.inks = readInks(canvas)
  }

  resize(width: number, height: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    if (width === this.width && height === this.height && dpr === this.dpr) return
    this.width = width
    this.height = height
    this.dpr = dpr
    this.canvas.width = Math.round(width * dpr)
    this.canvas.height = Math.round(height * dpr)
    this.layout()
  }

  setAudience(opening: number, total: number): void {
    if (opening === this.opening && total === this.total) return
    this.opening = opening
    this.total = total
    this.layout()
  }

  private layout(): void {
    if (this.width === 0 || this.height === 0) return
    this.house = layoutHouse(this.opening, this.total - this.opening, this.width, this.height)
    this.sprites.clear()
    this.onLayout(this.house)
    this.wake()
  }

  /** Shows new states. `via` is what to show first: on arrival, the older audience takes its
   *  seats, and only then do some of them leave. */
  show(states: Uint8Array, via: Uint8Array | null, still: boolean): void {
    const now = performance.now()
    if (still) {
      this.from = this.to = states
      this.next = null
      this.startedAt = 0
    } else {
      // Seats keep their numbers, so what is on screen carries over to the new states.
      const current = new Uint8Array(states.length)
      current.set(this.to.subarray(0, states.length))
      this.from = current
      this.to = via ?? states
      this.next = via ? states : null
      this.startedAt = now
      this.entering = via !== null
      this.spread = this.entering ? ENTER_SPREAD : CHANGE_SPREAD
    }
    this.wake()
  }

  setLit(lit: Uint8Array | null): void {
    this.lit = lit
    this.wake()
  }

  spotlight(seat: number | null): void {
    if (seat === this.spot) return
    this.spot = seat
    if (seat !== null) this.spotShown = seat
    this.wake()
  }

  /** The seat under a point, ignoring seats nobody has taken yet. */
  seatAt(x: number, y: number): number | null {
    const seat = nearestPlace(this.house, x, y, Math.max(this.house.pitch * 0.75, 12))
    return seat === null || !this.to[seat] ? null : seat
  }

  placeOf(seat: number): Place | undefined {
    return this.house.places[seat]
  }

  destroy(): void {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  private wake(): void {
    if (this.frame) return
    this.lastFrame = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  private readonly tick = (now: number): void => {
    this.frame = 0
    const step = Math.max(0, now - this.lastFrame) / SPOT_MS
    this.lastFrame = now
    const target = this.spot === null ? 0 : 1
    this.spotLevel =
      target > this.spotLevel
        ? Math.min(target, this.spotLevel + step)
        : Math.max(target, this.spotLevel - step)

    let moving = this.spotLevel !== target
    const elapsed = now - this.startedAt
    if (this.startedAt > 0) {
      const settled = this.spread + SEAT_MS
      if (elapsed < settled) moving = true
      else if (this.next && elapsed < settled + HOLD_MS) moving = true
      else if (this.next) {
        this.from = this.to
        this.to = this.next
        this.next = null
        this.entering = false
        this.spread = CHANGE_SPREAD * 1.6
        this.startedAt = now
        moving = true
      } else {
        this.from = this.to
        this.startedAt = 0
      }
    }
    this.draw(this.startedAt > 0 ? now - this.startedAt : Infinity)
    if (moving) this.frame = requestAnimationFrame(this.tick)
  }

  /** Each state is drawn once and then stamped, which keeps thousands of seats cheap. */
  private sprite(state: SeatState): HTMLCanvasElement {
    const cached = this.sprites.get(state)
    if (cached) return cached
    const size = Math.max(this.house.pitch, 7)
    const side = Math.ceil(size * 1.4 * this.dpr)
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = side
    const ctx = sprite.getContext('2d') as CanvasRenderingContext2D
    ctx.setTransform(this.dpr, 0, 0, this.dpr, side / 2, side / 2)
    drawSeat(ctx, state, this.house.pitch, this.inks)
    this.sprites.set(state, sprite)
    return sprite
  }

  private stamp(state: SeatState, x: number, y: number, alpha: number): void {
    if (state === SeatState.Later || alpha <= 0) return
    const { ctx, dpr } = this
    const sprite = this.sprite(state)
    ctx.globalAlpha = alpha
    // Snapped to whole device pixels, so every seat is as crisp as the next.
    ctx.drawImage(
      sprite,
      Math.round(x * dpr - sprite.width / 2),
      Math.round(y * dpr - sprite.height / 2)
    )
  }

  private draw(elapsed: number): void {
    const { ctx, dpr, house, inks } = this
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    const spotted = this.spotShown
    const level = easeOut(this.spotLevel)

    this.drawRail()

    const lift = house.pitch * 0.55
    // The crowd first, then whoever changed, so an empty chair is never hidden behind a head.
    for (const changed of [false, true]) {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      for (let i = 0; i < house.places.length; i++) {
        const to = this.to[i] as SeatState
        const from = this.from[i] as SeatState
        const stands = Math.max(to, from) >= SeatState.Renamed
        if (stands !== changed) continue
        const { x, y, row } = house.places[i]

        // The light falls off towards the back, except on the seats that matter.
        const depth = house.rows > 1 ? row / (house.rows - 1) : 0
        const fade = (state: SeatState): number =>
          state >= SeatState.Renamed ? 1 : 1 - 0.4 * depth
        let presence = this.lit && !this.lit[i] ? 0.16 : 1
        if (i === spotted) presence = 1
        else presence *= 1 - 0.5 * level

        const delay = this.entering
          ? depth * this.spread * 0.8 + jitter(i) * this.spread * 0.2
          : jitter(i) * this.spread
        const t = Math.min(1, Math.max(0, (elapsed - delay) / SEAT_MS))
        if (from === to || t >= 1) {
          this.stamp(to, x, y, fade(to) * presence)
          continue
        }
        if (t <= 0) {
          this.stamp(from, x, y, fade(from) * presence)
          continue
        }
        // People rise out of their seat to leave and drop into it to arrive; chairs stay put.
        const e = easeOut(t)
        const leaving = isPerson(from) && !isPerson(to)
        const arriving = isPerson(to) && !isPerson(from)
        this.stamp(from, x, y - (leaving ? e * lift : 0), fade(from) * presence * (1 - e))
        this.stamp(to, x, y - (arriving ? (1 - e) * lift : 0), fade(to) * presence * e)
      }
    }

    if (spotted !== null && level > 0 && house.places[spotted]) {
      const { x, y } = house.places[spotted]
      const size = Math.max(house.pitch * 1.55, 26)
      const radius = size * 1.25
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalAlpha = level
      ctx.fillStyle = inks.ground
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fill()
      const light = ctx.createRadialGradient(x, y, 0, x, y, radius)
      light.addColorStop(0, 'rgba(255, 230, 190, 0.46)')
      light.addColorStop(1, 'rgba(255, 230, 190, 0.18)')
      ctx.fillStyle = light
      ctx.fill()
      ctx.translate(x, y)
      drawSeat(ctx, this.to[spotted] as SeatState, size, inks)
    }

    // You, on stage.
    ctx.setTransform(dpr, 0, 0, dpr, house.stage.x * dpr, house.stage.y * dpr)
    ctx.globalAlpha = 1
    ctx.fillStyle = inks.ink
    ctx.beginPath()
    ctx.arc(0, -11, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-8.5, 12)
    ctx.bezierCurveTo(-8.5, -4, -5, -4.5, 0, -4.5)
    ctx.bezierCurveTo(5, -4.5, 8.5, -4, 8.5, 12)
    ctx.closePath()
    ctx.fill()
  }

  /** The rail between the opening audience and everyone who came later. */
  private drawRail(): void {
    if (!this.house.rail) return
    const { ctx, dpr, inks } = this
    const { radius, centreX, centreY, halfAngle } = this.house.rail
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.strokeStyle = inks.faint
    ctx.globalAlpha = 0.5
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(centreX, centreY, radius, -Math.PI / 2 - halfAngle, -Math.PI / 2 + halfAngle)
    ctx.stroke()
  }
}

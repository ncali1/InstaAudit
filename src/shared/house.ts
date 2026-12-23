export interface Place {
  x: number
  y: number
  /** Counted from the stage. */
  row: number
}

export interface House {
  /** Where each seat goes, in seat order: front row first, left to right. */
  places: Place[]
  /** Distance between neighbouring seats, in pixels. */
  pitch: number
  rows: number
  /** The rail between the opening audience and everyone who came later, if both exist. */
  rail: { radius: number; centreX: number; centreY: number; halfAngle: number } | null
  /** Where the performer stands. */
  stage: { x: number; y: number }
}

const MAX_PITCH = 34
const MIN_PITCH = 2.5
/** Room the performer needs in front of the middle of the front row. */
const STAGE_HEIGHT = 46
/** Space below the lowest seats. */
const EDGE = 6
/** Two aisles split each row into three blocks. */
const BLOCKS = 3

/** Lays out an auditorium seen from its stage: rows are arcs around the performer, who stands at
 *  the bottom centre. The first `opening` seats fill the front rows; the remaining `later` ones
 *  sit behind a rail. Seats are as large as the space allows. */
export function layoutHouse(opening: number, later: number, width: number, height: number): House {
  const centreX = width / 2
  /** The fan of seats that fills a given depth: its opening angle and its first and last rows. */
  const fan = (depth: number): { half: number; front: number; back: number } => {
    // It opens until its front row is still a proper row, but never so wide that the rows wrap
    // around the stage and leave the middle of the picture empty.
    let half = 0.38
    while (half < 0.62 && (1 - 0.42 * Math.cos(half)) / (2 * Math.sin(half)) > depth / width) {
      half += 0.01
    }
    const back = (width * 0.47) / Math.sin(half)
    return { half, back, front: Math.max(back * 0.25, (back - depth) / Math.cos(half)) }
  }
  // Curved rows already leave room for the performer; flat ones have to move back to make it.
  const full = Math.max(40, height - EDGE)
  const { half: opened, front: nearest } = fan(full)
  const room = EDGE + nearest * (1 - Math.cos(opened))
  const depth = Math.max(40, full - Math.max(0, STAGE_HEIGHT - room))
  const { half, front: frontRadius, back } = fan(depth)
  // The front row's ends touch the bottom of the seating area.
  const centreY = depth + frontRadius * Math.cos(half)
  // Halfway between the front row and the edge of the stage, but always within the frame.
  const frontRow = centreY - frontRadius
  const standAt = Math.min(height - 16, frontRow + Math.max(28, (height - frontRow) * 0.5))

  /** Seats a row holds, per block, once the aisles are taken out. */
  const perBlock = (radius: number, pitch: number): number => {
    const aisle = pitch * 1.1
    const arc = 2 * half * radius - aisle * (BLOCKS - 1)
    return Math.max(1, Math.floor(arc / BLOCKS / pitch))
  }

  const build = (pitch: number): House | null => {
    const places: Place[] = []
    let radius = frontRadius + pitch / 2
    let row = 0
    let rail: House['rail'] = null

    const fill = (count: number): boolean => {
      let left = count
      while (left > 0) {
        if (radius + pitch * 0.55 > back) return false
        const seatsPerBlock = perBlock(radius, pitch)
        const step = pitch / radius
        const blockAngle = (2 * half) / BLOCKS
        const angles: number[] = []
        for (let block = 0; block < BLOCKS; block++) {
          const middle = -half + blockAngle * (block + 0.5)
          for (let i = 0; i < seatsPerBlock; i++) {
            angles.push(middle + (i - (seatsPerBlock - 1) / 2) * step)
          }
        }
        // A row that isn't full is filled from the middle out.
        const used =
          left >= angles.length
            ? angles
            : [...angles]
                .sort((p, q) => Math.abs(p) - Math.abs(q))
                .slice(0, left)
                .sort((p, q) => p - q)
        for (const angle of used) {
          places.push({
            x: centreX + radius * Math.sin(angle),
            y: centreY - radius * Math.cos(angle),
            row
          })
        }
        left -= used.length
        radius += pitch
        row += 1
      }
      return true
    }

    if (!fill(opening)) return null
    if (opening > 0 && later > 0) {
      const gap = Math.max(pitch * 0.9, 10)
      rail = { radius: radius + (gap - pitch) / 2, centreX, centreY, halfAngle: half }
      radius += gap
    }
    if (!fill(later)) return null
    // A small audience doesn't reach the back wall, so everything moves up to stand in the middle.
    const lift = Math.max(0, Math.min(...places.map((p) => p.y)) - pitch) * 0.45
    for (const place of places) place.y -= lift
    if (rail) rail.centreY -= lift
    return { places, pitch, rows: row, rail, stage: { x: centreX, y: standAt - lift } }
  }

  for (let pitch = MAX_PITCH; pitch > MIN_PITCH; pitch -= pitch > 8 ? 0.25 : 0.1) {
    const house = build(pitch)
    if (house) return house
  }
  // Past the smallest seat that can still be seen, rows run on behind the back wall rather than
  // leaving anyone without a place.
  const step = Math.sqrt((width * depth) / Math.max(1, opening + later)) || 1
  const columns = Math.max(1, Math.floor(width / step))
  return {
    places: Array.from({ length: opening + later }, (_, i) => ({
      x: ((i % columns) + 0.5) * (width / columns),
      y: depth - (Math.floor(i / columns) + 0.5) * step,
      row: Math.floor(i / columns)
    })),
    pitch: step,
    rows: Math.ceil((opening + later) / columns),
    rail: null,
    stage: { x: centreX, y: height - 14 }
  }
}

/** The seat nearest to a point, if one is close enough to be meant. */
export function nearestPlace(house: House, x: number, y: number, reach: number): number | null {
  let best: number | null = null
  let bestDistance = reach * reach
  house.places.forEach((p, i) => {
    const distance = (p.x - x) ** 2 + (p.y - y) ** 2
    if (distance <= bestDistance) {
      best = i
      bestDistance = distance
    }
  })
  return best
}

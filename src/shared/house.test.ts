import { describe, expect, it } from 'vitest'
import { layoutHouse, nearestPlace } from './house'

const sizes: [string, number, number][] = [
  ['laptop', 860, 430],
  ['wide screen', 1300, 640],
  ['phone', 358, 270],
  ['small phone', 288, 240]
]

describe('layoutHouse', () => {
  it.each(sizes)('gives everyone a separate seat inside the frame on a %s', (_, width, height) => {
    for (const [opening, later] of [[1, 0], [12, 3], [400, 60], [2500, 900], [0, 50]]) {
      const house = layoutHouse(opening, later, width, height)
      expect(house.places).toHaveLength(opening + later)
      for (const p of house.places) {
        expect(p.x).toBeGreaterThan(0)
        expect(p.x).toBeLessThan(width)
        expect(p.y).toBeGreaterThan(0)
        expect(p.y).toBeLessThan(height)
      }
      const spots = new Set(house.places.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`))
      expect(spots.size).toBe(opening + later)
    }
  })

  it('puts the opening audience in front of everyone who came later', () => {
    const house = layoutHouse(200, 40, 800, 400)
    const lastOpening = Math.max(...house.places.slice(0, 200).map((p) => p.row))
    const firstLater = Math.min(...house.places.slice(200).map((p) => p.row))
    expect(firstLater).toBeGreaterThan(lastOpening)
    expect(house.rail).not.toBeNull()
  })

  it('needs no rail when nobody came later', () => {
    expect(layoutHouse(200, 0, 800, 400).rail).toBeNull()
  })

  it('still seats a very large audience', () => {
    expect(layoutHouse(60000, 5000, 358, 270).places).toHaveLength(65000)
  })
})

describe('nearestPlace', () => {
  it('finds the seat under the pointer and nothing in empty space', () => {
    const house = layoutHouse(100, 0, 800, 400)
    const seat = house.places[42]
    expect(nearestPlace(house, seat.x + 2, seat.y - 2, house.pitch)).toBe(42)
    expect(nearestPlace(house, 2, 2, house.pitch)).toBeNull()
  })
})

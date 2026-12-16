export type Point = {
  x: number
  y: number
  phase: number
  size: number
}

const AREA_PER_POINT = 1000
const BAND_HEIGHT = 240

/**
 * The stars of a viewport, laid out in horizontal bands, each seeded by the
 * width and its rank. A taller viewport only adds bands below and moves no
 * star: a phone whose address bar slides away keeps its sky, and only a new
 * width draws a new one. The last band reaches below the viewport.
 */
export function createPoints(width: number, height: number): Point[] {
  const bandCount = Math.ceil(height / BAND_HEIGHT)
  const pointsPerBand = Math.ceil((width * BAND_HEIGHT) / AREA_PER_POINT)
  const points: Point[] = []

  for (let band = 0; band < bandCount; band += 1) {
    let seed =
      (Math.imul(width, 73856093) ^ Math.imul(band + 1, 19349663)) >>> 0
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }

    for (let index = 0; index < pointsPerBand; index += 1) {
      points.push({
        x: random() * width,
        y: (band + random()) * BAND_HEIGHT,
        phase: random() * Math.PI * 2,
        size: 0.5 + random() * 0.38,
      })
    }
  }

  return points
}

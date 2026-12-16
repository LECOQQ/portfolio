import { describe, expect, it } from 'vitest'
import { createPoints } from '@/ui/particle-points'

describe('particle field', () => {
  it('keeps every star when only the viewport height changes', () => {
    // A phone whose address bar slides away: 664, then 750 pixels high.
    const short = createPoints(390, 664)
    const tall = createPoints(390, 750)

    expect(tall.length).toBeGreaterThan(short.length)
    expect(tall.slice(0, short.length)).toEqual(short)
    expect(createPoints(390, 664)).toEqual(short)
  })

  it('draws a new sky for a new width', () => {
    expect(createPoints(844, 390)[0]).not.toEqual(createPoints(390, 844)[0])
  })

  it('keeps one star per thousand square pixels, down to the last band', () => {
    const points = createPoints(1440, 960)

    expect(points).toHaveLength(4 * 346)
    expect(Math.max(...points.map((point) => point.y))).toBeLessThan(960)
    expect(Math.max(...points.map((point) => point.x))).toBeLessThan(1440)
  })
})

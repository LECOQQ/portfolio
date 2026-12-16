import { describe, expect, it } from 'vitest'
import {
  contrastRatio,
  readThemeColors,
} from '@/features/dev-tools/infrastructure/theme-colors'

// test-changed: reads files by path (the module scans the components' sources)

describe('contrastRatio', () => {
  it('follows the WCAG scale, from 1 to 21', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5)
    expect(contrastRatio('#a6ad78', '#a6ad78')).toBe(1)
  })
})

describe('readThemeColors', () => {
  const colors = readThemeColors()

  it('reads the theme tokens and measures them on the page background', () => {
    const names = colors.theme.map((color) => color.name)

    expect(names).toEqual(
      expect.arrayContaining([
        'site-background',
        'site-foreground',
        'site-accent',
      ]),
    )
    expect(colors.background).toBe(
      colors.theme.find((color) => color.name === 'site-background')?.value,
    )
    for (const color of colors.theme) {
      expect(color.value).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it('lists hand-written colours with where they are, brand logos aside', () => {
    const places = colors.hardCoded.flatMap((color) => color.places)

    for (const place of places) {
      expect(place).toMatch(/^[\w./()-]+\.tsx?:\d+$/)
    }
    expect(
      places.some((place) =>
        place.startsWith('features/projects/ui/tech-icon.tsx'),
      ),
    ).toBe(false)
  })
})

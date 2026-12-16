import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** A colour token of the theme (app/globals.css), named as Tailwind names it. */
export type ThemeColor = { name: string; value: string; contrast: number }

/** A colour written in a component instead of a theme token. */
export type HardCodedColor = {
  value: string
  contrast: number
  places: string[]
}

export type ThemeColors = {
  background: string
  theme: ThemeColor[]
  hardCoded: HardCodedColor[]
}

const THEME_FILE = 'app/globals.css'
const SOURCE_DIRECTORIES = ['app', 'components', 'features', 'lib', 'ui']
// Third-party logos keep their brand colours: they are not the site's palette,
// and this reader's own fallback is not a colour of the site either.
const IGNORED_FILES = new Set([
  'features/projects/ui/tech-icon.tsx',
  'features/dev-tools/infrastructure/theme-colors.ts',
])
const THEME_COLOR = /--color-([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g
const HEX_COLOR = /#[0-9a-fA-F]{6}\b/g

function channel(value: number): number {
  const ratio = value / 255
  return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((index) =>
    channel(Number.parseInt(hex.slice(index, index + 2), 16)),
  )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/** WCAG contrast ratio of two #rrggbb colours, from 1 to 21. */
export function contrastRatio(first: string, second: string): number {
  const [lighter = 0, darker = 0] = [luminance(first), luminance(second)].sort(
    (a, b) => b - a,
  )
  return (lighter + 0.05) / (darker + 0.05)
}

function sourceFiles(directory: string): string[] {
  return readdirSync(join(process.cwd(), directory), { withFileTypes: true })
    .flatMap((entry) => {
      const path = `${directory}/${entry.name}`
      if (entry.isDirectory()) return sourceFiles(path)
      return /\.tsx?$/.test(entry.name) ? [path] : []
    })
    .sort()
}

/**
 * The colours of the site as the catalogue shows them: the theme tokens, then
 * every colour a component writes by hand, with its contrast on the page
 * background. Read from the files at each request, so a new colour shows up
 * without being listed anywhere.
 */
export function readThemeColors(): ThemeColors {
  const css = readFileSync(join(process.cwd(), THEME_FILE), 'utf8')
  const tokens = [...css.matchAll(THEME_COLOR)].map((match) => ({
    name: match[1] ?? '',
    value: (match[2] ?? '').toLowerCase(),
  }))
  const background =
    tokens.find((token) => token.name === 'site-background')?.value ?? '#000000'

  const places = new Map<string, string[]>()
  for (const file of SOURCE_DIRECTORIES.flatMap(sourceFiles)) {
    if (IGNORED_FILES.has(file)) continue
    readFileSync(join(process.cwd(), file), 'utf8')
      .split('\n')
      .forEach((line, index) => {
        for (const [hex] of line.matchAll(HEX_COLOR)) {
          const value = hex.toLowerCase()
          places.set(value, [
            ...(places.get(value) ?? []),
            `${file}:${index + 1}`,
          ])
        }
      })
  }

  return {
    background,
    theme: tokens.map((token) => ({
      ...token,
      contrast: contrastRatio(token.value, background),
    })),
    hardCoded: [...places]
      .map(([value, at]) => ({
        value,
        contrast: contrastRatio(value, background),
        places: at,
      }))
      .sort((a, b) => a.value.localeCompare(b.value)),
  }
}

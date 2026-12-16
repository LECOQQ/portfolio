import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { formatContentDate } from '@/lib/content-date'

const SOURCE_FOLDERS = ['app', 'components', 'features', 'lib', 'ui']
const DATE_FORMATTING = /toLocale(Date|Time)?String|Intl\.DateTimeFormat\(/

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return /\.tsx?$/.test(path) ? [path] : []
  })
}

describe('formatContentDate', () => {
  const fields = { day: 'numeric', month: 'long', year: 'numeric' } as const

  it('writes a date in the language of the page', () => {
    expect(formatContentDate('2026-03-05', 'fr-FR', fields)).toBe('5 mars 2026')
    expect(formatContentDate('2026-03-05', 'en-US', fields)).toBe(
      'March 5, 2026',
    )
  })

  it('keeps the UTC day of a timestamp, wherever the page is built', () => {
    expect(formatContentDate('2026-03-05T23:30:00Z', 'en-US', fields)).toBe(
      'March 5, 2026',
    )
  })

  it('is the only place that formats a date', () => {
    const elsewhere = SOURCE_FOLDERS.flatMap(sourceFiles).filter(
      (path) =>
        path !== join('lib', 'content-date.ts') &&
        DATE_FORMATTING.test(readFileSync(path, 'utf8')),
    )
    expect(elsewhere).toEqual([])
  })
})

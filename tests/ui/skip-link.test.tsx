import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MAIN_CONTENT, MAIN_CONTENT_ID } from '@/lib/main-content'
import { SkipLink } from '@/ui/skip-link'

const SOURCE_FOLDERS = ['app', 'components', 'features', 'ui']

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return path.endsWith('.tsx') ? [path] : []
  })
}

describe('skip link', () => {
  it('points at the main content, in French', () => {
    render(<SkipLink locale="fr-FR" />)
    expect(
      screen.getByRole('link', { name: 'Aller au contenu' }),
    ).toHaveAttribute('href', `#${MAIN_CONTENT_ID}`)
  })

  it('points at the main content, in English', () => {
    render(<SkipLink locale="en-US" />)
    expect(
      screen.getByRole('link', { name: 'Skip to main content' }),
    ).toHaveAttribute('href', `#${MAIN_CONTENT_ID}`)
  })

  it('has a target that can take the focus', () => {
    expect(MAIN_CONTENT).toEqual({ id: MAIN_CONTENT_ID, tabIndex: -1 })
  })

  it('is the first element of every page', () => {
    const layout = readFileSync('ui/site-root-layout.tsx', 'utf8')
    const body = layout.slice(layout.indexOf('<body'))
    expect(body.indexOf('<SkipLink')).toBeGreaterThan(-1)
    expect(body.indexOf('<SkipLink')).toBeLessThan(
      body.indexOf('<StructuredData'),
    )
  })

  it('finds its target on every page: each main region carries the id', () => {
    const regions = SOURCE_FOLDERS.flatMap(sourceFiles).flatMap((path) =>
      [...readFileSync(path, 'utf8').matchAll(/<main\b[^>]*>/g)].map(
        (match) => ({ path, tag: match[0] }),
      ),
    )
    expect(regions.length).toBeGreaterThan(0)
    expect(
      regions.filter(({ tag }) => !tag.includes('{...MAIN_CONTENT}')),
    ).toEqual([])
  })
})

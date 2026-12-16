import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('editorial styles', () => {
  const styles = readFileSync(join(process.cwd(), 'app/globals.css'), 'utf8')

  it('keeps Markdown emphasis in the site foreground palette', () => {
    expect(styles).toContain('--tw-prose-bold: var(--color-site-foreground);')
  })

  it('balances headings and smooths body copy in every language', () => {
    // Applied globally on purpose: a per-component class would drift the
    // moment a new heading is added, and the two locales wrap differently.
    expect(styles).toMatch(
      /:where\(h1, h2, h3, h4, h5, h6\) \{\s*text-wrap: balance;/,
    )
    expect(styles).toMatch(
      /:where\(p, li, figcaption, blockquote\) \{\s*text-wrap: pretty;/,
    )
  })

  it('leaves an authored line break in charge of its own wrapping', () => {
    expect(styles).toMatch(
      /:where\(\[class~='whitespace-pre-line'\]\) \{\s*text-wrap: initial;/,
    )
  })
})

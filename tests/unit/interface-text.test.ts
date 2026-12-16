import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ENGLISH_LOCALE } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

const SOURCE_ROOTS = ['app', 'features', 'ui', 'components']
/** The roots whose text reaches a visitor: `lib` builds the structured data. */
const TEXT_ROOTS = [...SOURCE_ROOTS, 'lib']
const SOURCE_FILE = /\.tsx?$/

/**
 * Where a literal accessible text may stay: the dev tools never reach the
 * export (`scripts/build.sh` refuses them), and a word spelled the same in
 * both languages has nothing to translate.
 */
const LITERAL_ALLOWED = [
  /^features\/dev-tools\//,
  /^components\/end-cta\.tsx$/,
  /^components\/mdx\/terminal\.tsx$/,
]

/**
 * An accessible attribute written with a literal between double or single
 * quotes, or an expression (`{'…'}`, `{cond ? '…' : x}`) that holds one.
 */
const LITERAL_ATTRIBUTE =
  /\b(?:aria-label|aria-description|alt|title|placeholder)=(?:"[^"{}]*\p{L}[^"{}]*"|'[^'{}]*\p{L}[^'{}]*'|\{[^{}]*['"`][^'"`${}]*\p{L}[^'"`${}]*['"`][^{}]*\})/gu

/**
 * A conditional on the language that picks a literal text, in or out of an
 * attribute: both languages belong in lib/ui-messages.
 */
const LANGUAGE_TERNARY =
  /\b(?:is(?:English|French)|locale\s*[!=]==\s*(?:ENGLISH_LOCALE|DEFAULT_LOCALE|'en-US'|'fr-FR'))\s*\?[^;{}'"`]{0,80}['"`][^'"`]*\p{L}/gu

/** A space before `:`, `;`, `!` or `?`, as French sets it and English does not. */
const FRENCH_SPACING = /\s[:;!?]/

/** `${label} : ${value}`: the French spacing written into a template. */
const LABEL_COLON = /\}\s:\s\$\{/

const TS_FILE = /\.tsx?$/

/** Build-time diagnostics, written in French for the maintainer only. */
const COLON_ALLOWED = [
  /^features\/dev-tools\//,
  /^features\/projects\/application\/tech-catalog\.ts$/,
]

function sourceFiles(directory: string, pattern = SOURCE_FILE): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(path, pattern)
    return pattern.test(entry.name) ? [path] : []
  })
}

/** `file:line  match` for each literal text of a source that `pattern` finds. */
function literalTexts(
  file: string,
  source: string,
  pattern = LITERAL_ATTRIBUTE,
): string[] {
  return [...source.matchAll(pattern)].map((match) => {
    const line = source.slice(0, match.index).split('\n').length
    return `${file}:${line}  ${match[0]}`
  })
}

describe('Interface text', () => {
  it('has no literal aria-label, alt, title or placeholder in a component', () => {
    const literals = TEXT_ROOTS.flatMap((root) => sourceFiles(root))
      .filter((file) => !LITERAL_ALLOWED.some((allowed) => allowed.test(file)))
      .flatMap((file) => literalTexts(file, readFileSync(file, 'utf8')))

    expect(
      literals,
      'put the text in lib/ui-messages, in both languages',
    ).toEqual([])
  })

  it('picks no literal text with a conditional on the language', () => {
    const ternaries = TEXT_ROOTS.flatMap((root) => sourceFiles(root)).flatMap(
      (file) =>
        literalTexts(file, readFileSync(file, 'utf8'), LANGUAGE_TERNARY),
    )

    expect(
      ternaries,
      'put the text in lib/ui-messages, in both languages',
    ).toEqual([])
  })

  it('spaces no English message before a colon, a semicolon or a mark', () => {
    const spaced: string[] = []
    const walk = (value: unknown, path: string) => {
      if (typeof value === 'string') {
        if (FRENCH_SPACING.test(value)) spaced.push(`${path}: ${value}`)
      } else if (value && typeof value === 'object') {
        for (const [key, child] of Object.entries(value)) {
          walk(child, `${path}.${key}`)
        }
      }
    }
    walk(getUiMessages(ENGLISH_LOCALE), 'en')

    expect(spaced).toEqual([])
  })

  it('writes no colon between a label and its value outside lib/i18n', () => {
    const joined = SOURCE_ROOTS.flatMap((root) => sourceFiles(root, TS_FILE))
      .filter((file) => !COLON_ALLOWED.some((allowed) => allowed.test(file)))
      .flatMap((file) =>
        readFileSync(file, 'utf8')
          .split('\n')
          .flatMap((line, index) =>
            LABEL_COLON.test(line)
              ? [`${file}:${index + 1}  ${line.trim()}`]
              : [],
          ),
      )

    expect(joined, 'use labelled() from lib/i18n').toEqual([])
  })

  it('sees a literal aria-label, whichever way it is written', () => {
    expect(literalTexts('a.tsx', '<ul aria-label="Questions">')).toHaveLength(1)
    expect(literalTexts('a.tsx', "<ul aria-label={'Questions'}>")).toHaveLength(
      1,
    )
    expect(literalTexts('a.tsx', '<img alt="Un portrait" />')).toHaveLength(1)
    expect(literalTexts('a.tsx', "<ul aria-label='Questions'>")).toHaveLength(1)
    expect(
      literalTexts('a.tsx', "<button title={open ? 'Fermer' : 'Ouvrir'}>"),
    ).toHaveLength(1)
    expect(literalTexts('a.tsx', '<ul aria-label={label}>')).toHaveLength(0)
    expect(
      literalTexts('a.tsx', '<ul aria-label={open ? a : b}>'),
    ).toHaveLength(0)
    expect(literalTexts('a.tsx', '<img alt="" />')).toHaveLength(0)
    expect(
      literalTexts('a.tsx', '<img alt={cover ?? undefined} />'),
    ).toHaveLength(0)
  })

  it('sees a literal picked by a language, whichever way it is written', () => {
    const seen = (source: string) =>
      literalTexts('a.ts', source, LANGUAGE_TERNARY)

    expect(seen("name: isEnglish ? 'Writing' : 'Écrits'")).toHaveLength(1)
    expect(seen("name: locale === 'en-US' ? x : 'Écrits'")).toHaveLength(1)
    expect(seen('name: locale !== ENGLISH_LOCALE ? `Écrits` : x')).toHaveLength(
      1,
    )
    expect(seen('name: isEnglish ? labels.blog : labels.writing')).toHaveLength(
      0,
    )
    expect(seen("loading: priority ? 'eager' : 'lazy'")).toHaveLength(0)
  })
})

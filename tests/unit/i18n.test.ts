import { describe, expect, it } from 'vitest'
import { formatMessage, getUiMessages, pluralize } from '@/lib/i18n-messages'
import {
  createLocaleCookie,
  DEFAULT_LOCALE,
  ENGLISH_LOCALE,
  isLocale,
  labelled,
  localeConfig,
  localizePath,
  localizeContentBasename,
  locales,
  parseContentBasename,
  readLocaleCookie,
  stripLocalePrefix,
  type Locale,
} from '@/lib/i18n'
import { FUNCTIONAL_COOKIE_MAX_AGE } from '@/lib/functional-cookie'

describe('i18n routing', () => {
  it('keeps French at the root and prefixes English routes', () => {
    expect(localizePath('/about/', DEFAULT_LOCALE)).toBe('/about/')
    expect(localizePath('/about/', ENGLISH_LOCALE)).toBe('/en/about/')
    expect(localizePath('/en/projects/demo', DEFAULT_LOCALE)).toBe(
      '/projects/demo',
    )
    expect(localizePath('/', ENGLISH_LOCALE)).toBe('/en/')
  })

  it('removes only the supported English URL prefix', () => {
    expect(stripLocalePrefix('/en')).toBe('/')
    expect(stripLocalePrefix('/en/')).toBe('/')
    expect(stripLocalePrefix('/en/about/')).toBe('/about/')
    expect(stripLocalePrefix('/enough')).toBe('/enough')
  })

  it('reads every prefix from localeConfig, so one more locale needs no code', () => {
    // The config is declared `as const`, not frozen: a third locale is added
    // the way a developer would, then taken away again.
    const config = localeConfig as unknown as Record<string, object>
    const mutableLocales = locales as unknown as string[]
    config['xx-XX'] = { ...localeConfig[ENGLISH_LOCALE], prefix: '/xx' }
    mutableLocales.push('xx-XX')

    try {
      const extra = 'xx-XX' as Locale

      expect(localizePath('/about/', extra)).toBe('/xx/about/')
      expect(localizePath('/', extra)).toBe('/xx/')
      expect(stripLocalePrefix('/xx/about/')).toBe('/about/')
      expect(stripLocalePrefix('/xx')).toBe('/')
      expect(localizePath('/xx/about/', ENGLISH_LOCALE)).toBe('/en/about/')
      expect(localizePath('/en/about/', extra)).toBe('/xx/about/')
      expect(localizePath('/xx/about/', DEFAULT_LOCALE)).toBe('/about/')
    } finally {
      mutableLocales.pop()
      delete config['xx-XX']
    }
  })

  it('sets a label apart from its value the way each language does', () => {
    expect(labelled('Dernière mise à jour', '4 juillet', DEFAULT_LOCALE)).toBe(
      'Dernière mise à jour : 4 juillet',
    )
    expect(labelled('Last updated', '4 July', ENGLISH_LOCALE)).toBe(
      'Last updated: 4 July',
    )
  })

  it('rejects unknown locale values', () => {
    expect(isLocale('fr-FR')).toBe(true)
    expect(isLocale('en-US')).toBe(true)
    expect(isLocale('en')).toBe(false)
  })

  it('creates a one-year functional preference cookie', () => {
    expect(createLocaleCookie(ENGLISH_LOCALE, true)).toBe(
      `locale=en-US; Path=/; Max-Age=${FUNCTIONAL_COOKIE_MAX_AGE}; SameSite=Lax; Secure`,
    )
    expect(createLocaleCookie(DEFAULT_LOCALE, false)).not.toContain('Secure')
  })

  it('reads only supported locale cookie values', () => {
    expect(readLocaleCookie('theme=dark; locale=en-US')).toBe(ENGLISH_LOCALE)
    expect(readLocaleCookie('locale=de-DE')).toBeUndefined()
    expect(readLocaleCookie('locale=%E0%A4%A')).toBeUndefined()
  })

  it('maps a content basename to the locale it is written in', () => {
    expect(localizeContentBasename('my-post', DEFAULT_LOCALE)).toBe('my-post')
    expect(localizeContentBasename('my-post', ENGLISH_LOCALE)).toBe(
      'my-post.en',
    )
    expect(parseContentBasename('my-post')).toEqual({
      slug: 'my-post',
      locale: DEFAULT_LOCALE,
    })
    expect(parseContentBasename('my-post.en')).toEqual({
      slug: 'my-post',
      locale: ENGLISH_LOCALE,
    })
    expect(parseContentBasename('my-post-en')).toEqual({
      slug: 'my-post-en',
      locale: DEFAULT_LOCALE,
    })
  })

  it('fills message placeholders and leaves unknown ones alone', () => {
    expect(
      formatMessage('{visible} articles sur {total} affichés', {
        visible: 3,
        total: 4,
      }),
    ).toBe('3 articles sur 4 affichés')
    expect(formatMessage('{a} {b}', { a: 'x' })).toBe('x {b}')
  })

  it('picks the plural form each language actually uses', () => {
    const forms = { one: 'article', other: 'articles' }

    // French counts zero as singular, English does not.
    expect(pluralize(DEFAULT_LOCALE, 0, forms)).toBe('article')
    expect(pluralize(DEFAULT_LOCALE, 1, forms)).toBe('article')
    expect(pluralize(DEFAULT_LOCALE, 2, forms)).toBe('articles')
    expect(pluralize(ENGLISH_LOCALE, 0, forms)).toBe('articles')
    expect(pluralize(ENGLISH_LOCALE, 1, forms)).toBe('article')
  })

  it('exposes the same message keys in both locales', () => {
    const collectKeys = (value: unknown, prefix = ''): string[] =>
      value && typeof value === 'object' && !Array.isArray(value)
        ? Object.entries(value).flatMap(([key, nested]) =>
            collectKeys(nested, `${prefix}${key}.`),
          )
        : [prefix]

    expect(collectKeys(getUiMessages(ENGLISH_LOCALE)).sort()).toEqual(
      collectKeys(getUiMessages(DEFAULT_LOCALE)).sort(),
    )
  })

  it('never leaves a French word such as "des", "votre" or "pour" in an English message', () => {
    const flatten = (value: unknown): string[] =>
      typeof value === 'string'
        ? [value]
        : Array.isArray(value)
          ? value.flatMap(flatten)
          : value && typeof value === 'object'
            ? Object.values(value).flatMap(flatten)
            : []

    const frenchOnly = /(\bd’|\bl’|\bqu’|\bLes\b|\bdes\b|\bvotre\b|\bpour\b)/
    for (const message of flatten(getUiMessages(ENGLISH_LOCALE))) {
      expect(message).not.toMatch(frenchOnly)
    }
  })
})

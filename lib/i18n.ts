import {
  createFunctionalCookie,
  createFunctionalCookieRemoval,
} from './functional-cookie.ts'

export const locales = ['fr-FR', 'en-US'] as const

export type Locale = (typeof locales)[number]

export const DEFAULT_LOCALE: Locale = 'fr-FR'
export const ENGLISH_LOCALE: Locale = 'en-US'
export const LOCALE_COOKIE_NAME = 'locale'

export const localeConfig = {
  'fr-FR': {
    htmlLang: 'fr-FR',
    openGraphLocale: 'fr_FR',
    prefix: '',
    contentSuffix: '',
    shortLabel: 'FR',
    label: 'Français',
    labelSeparator: ' : ',
  },
  'en-US': {
    htmlLang: 'en-US',
    openGraphLocale: 'en_US',
    prefix: '/en',
    contentSuffix: '.en',
    shortLabel: 'EN',
    label: 'English',
    labelSeparator: ': ',
  },
} as const satisfies Record<
  Locale,
  {
    htmlLang: string
    openGraphLocale: string
    prefix: string
    /** Suffix appended to an MDX basename to hold this locale's translation
     * (`<slug>.en.mdx`). The canonical locale owns the bare `<slug>.mdx`, so
     * its suffix is empty. */
    contentSuffix: string
    shortLabel: string
    label: string
    /** What sits between a label and its value: French sets a space before
     * the colon, English does not. */
    labelSeparator: string
  }
>

/** `label` and `value` as one text, spaced the way `locale` writes a colon. */
export function labelled(label: string, value: string, locale: Locale) {
  return `${label}${localeConfig[locale].labelSeparator}${value}`
}

/**
 * Locales that can own a dedicated content file. The canonical locale's empty
 * suffix is left out: it matches everything and is the fallback of
 * `parseContentBasename`.
 */
const SUFFIXED_LOCALES = locales.filter(
  (locale) => localeConfig[locale].contentSuffix !== '',
)

/**
 * Basename (without extension) of the content file holding `slug` for
 * `locale`, e.g. `('my-post', 'en-US') -> 'my-post.en'`.
 */
export function localizeContentBasename(slug: string, locale: Locale): string {
  return `${slug}${localeConfig[locale].contentSuffix}`
}

/**
 * Reverses {@link localizeContentBasename}: splits a content basename into
 * the slug it belongs to and the locale it is written in. A basename with no
 * known suffix belongs to the canonical locale.
 */
export function parseContentBasename(basename: string): {
  slug: string
  locale: Locale
} {
  for (const locale of SUFFIXED_LOCALES) {
    const suffix = localeConfig[locale].contentSuffix
    if (basename.endsWith(suffix)) {
      return { slug: basename.slice(0, -suffix.length), locale }
    }
  }

  return { slug: basename, locale: DEFAULT_LOCALE }
}

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale)
}

/** Removes the URL prefix of whichever locale owns `pathname`, if any. */
export function stripLocalePrefix(pathname: string): string {
  for (const locale of locales) {
    const { prefix } = localeConfig[locale]
    if (prefix === '') continue
    if (pathname === prefix) return '/'
    if (pathname.startsWith(`${prefix}/`)) {
      return pathname.slice(prefix.length) || '/'
    }
  }
  return pathname || '/'
}

export function localizePath(pathname: string, locale: Locale): string {
  const basePath = stripLocalePrefix(pathname)
  const { prefix } = localeConfig[locale]

  if (basePath === '/') return `${prefix}/`
  return `${prefix}${basePath}`
}

export function createLocaleCookie(locale: Locale, secure: boolean): string {
  return createFunctionalCookie(
    LOCALE_COOKIE_NAME,
    encodeURIComponent(locale),
    secure,
  )
}

/** Expires the language choice, so that the browser language applies again. */
export function createLocaleCookieRemoval(): string {
  return createFunctionalCookieRemoval(LOCALE_COOKIE_NAME)
}

export function readLocaleCookie(cookieHeader: string): Locale | undefined {
  const rawValue = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${LOCALE_COOKIE_NAME}=`))
    ?.slice(`${LOCALE_COOKIE_NAME}=`.length)

  if (!rawValue) return undefined

  try {
    const value = decodeURIComponent(rawValue)
    return isLocale(value) ? value : undefined
  } catch {
    return undefined
  }
}

import { describe, expect, it } from 'vitest'
import {
  createCookieNoticeCookie,
  createCookieNoticeRemoval,
  isCookieNoticeDismissed,
} from '@/lib/cookie-notice'
import { FUNCTIONAL_COOKIE_MAX_AGE } from '@/lib/functional-cookie'
import {
  createLocaleCookie,
  createLocaleCookieRemoval,
  ENGLISH_LOCALE,
} from '@/lib/i18n'

describe('cookie notice cookie', () => {
  it('keeps the dismissal for twelve months, on the whole site', () => {
    expect(createCookieNoticeCookie(false)).toBe(
      `cookie-notice=dismissed; Path=/; Max-Age=${FUNCTIONAL_COOKIE_MAX_AGE}; SameSite=Lax`,
    )
    expect(FUNCTIONAL_COOKIE_MAX_AGE).toBe(31_536_000)
  })

  it('lasts as long, with the same attributes, as the language cookie', () => {
    const attributes = (cookie: string) => cookie.split('; ').slice(1)

    expect(attributes(createCookieNoticeCookie(true))).toEqual(
      attributes(createLocaleCookie(ENGLISH_LOCALE, true)),
    )
  })

  it('expires the dismissal and the language choice the same way', () => {
    expect(createCookieNoticeRemoval()).toBe(
      'cookie-notice=; Path=/; Max-Age=0',
    )
    expect(createLocaleCookieRemoval()).toBe('locale=; Path=/; Max-Age=0')
  })

  it('is marked Secure over HTTPS', () => {
    expect(createCookieNoticeCookie(true)).toMatch(/; Secure$/)
  })

  it('reads the dismissal among other cookies', () => {
    expect(isCookieNoticeDismissed('locale=en; cookie-notice=dismissed')).toBe(
      true,
    )
  })

  it('ignores a missing, empty or foreign value', () => {
    expect(isCookieNoticeDismissed('')).toBe(false)
    expect(isCookieNoticeDismissed('locale=fr')).toBe(false)
    expect(isCookieNoticeDismissed('cookie-notice=')).toBe(false)
    expect(isCookieNoticeDismissed('xcookie-notice=dismissed')).toBe(false)
  })
})

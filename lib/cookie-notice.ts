import {
  createFunctionalCookie,
  createFunctionalCookieRemoval,
} from './functional-cookie.ts'

/**
 * The notice that tells first-time visitors how the site measures its
 * audience. Closing it sets a strictly functional cookie, described in the
 * privacy policy, so that it does not come back for twelve months.
 */
export const COOKIE_NOTICE_COOKIE_NAME = 'cookie-notice'

const DISMISSED = 'dismissed'

export function createCookieNoticeCookie(secure: boolean): string {
  return createFunctionalCookie(COOKIE_NOTICE_COOKIE_NAME, DISMISSED, secure)
}

export function isCookieNoticeDismissed(cookieHeader: string): boolean {
  return cookieHeader
    .split(';')
    .some((part) => part.trim() === `${COOKIE_NOTICE_COOKIE_NAME}=${DISMISSED}`)
}

/** Expires the dismissal, so that the notice shows again (dev palette). */
export function createCookieNoticeRemoval(): string {
  return createFunctionalCookieRemoval(COOKIE_NOTICE_COOKIE_NAME)
}

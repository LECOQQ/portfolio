/**
 * The one rule of the site's strictly functional cookies (the language choice
 * and the closed cookie notice): twelve months, on the whole site. The privacy
 * policy describes exactly this.
 */
export const FUNCTIONAL_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

export function createFunctionalCookie(
  name: string,
  value: string,
  secure: boolean,
): string {
  return [
    `${name}=${value}`,
    'Path=/',
    `Max-Age=${FUNCTIONAL_COOKIE_MAX_AGE}`,
    'SameSite=Lax',
    ...(secure ? ['Secure'] : []),
  ].join('; ')
}

/** Expires a functional cookie on the whole site. */
export function createFunctionalCookieRemoval(name: string): string {
  return `${name}=; Path=/; Max-Age=0`
}

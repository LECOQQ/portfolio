/**
 * What every page's `<main>` carries so that the skip link (ui/skip-link.tsx)
 * has a target: an id to point at, and a tabindex so that the focus can land
 * on it without making it a stop of the Tab order.
 */
export const MAIN_CONTENT_ID = 'main-content'

export const MAIN_CONTENT = { id: MAIN_CONTENT_ID, tabIndex: -1 } as const

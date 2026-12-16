import type { DevCommandId } from '@/features/dev-tools/application/dev-commands'
import { createCookieNoticeRemoval } from '@/lib/cookie-notice'
import {
  ENGLISH_LOCALE,
  DEFAULT_LOCALE,
  createLocaleCookieRemoval,
  localizePath,
} from '@/lib/i18n'
import {
  INDEX_VIEW_STORAGE_KEY,
  showIndexViewForReview,
} from '@/lib/index-view'
import { PAGE_SIZE_STORAGE_KEY } from '@/lib/pagination-state'
import { showCookieNoticeAgain } from '@/ui/cookie-notice'

type DevCommandContext = {
  pathname: string
  navigate: (_href: string) => void
}

const NO_MATCH_QUERY = 'aucun-resultat-mode-dev'

// A React-controlled input only sees a value set through the native setter,
// followed by the event React listens to.
function typeInto(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

/** Puts the current page in the state a command names. */
export function runDevCommand(id: DevCommandId, context: DevCommandContext) {
  switch (id) {
    case 'cookie-notice':
      showCookieNoticeAgain()
      return
    case 'resume-dialog':
      document
        .querySelector<HTMLButtonElement>(
          'button[data-umami-event="cv-request-open"]',
        )
        ?.click()
      return
    case 'index-table':
      showIndexViewForReview('table')
      return
    case 'index-cards':
      showIndexViewForReview('cards')
      return
    case 'empty-search': {
      const input = document.querySelector<HTMLInputElement>(
        'input[type="search"]',
      )
      if (input) typeInto(input, NO_MATCH_QUERY)
      return
    }
    case 'locale-en':
      context.navigate(localizePath(context.pathname, ENGLISH_LOCALE))
      return
    case 'locale-fr':
      context.navigate(localizePath(context.pathname, DEFAULT_LOCALE))
      return
    case 'not-found':
      // The palette already opened the missing page: nothing left to do.
      return
    case 'reset':
      document.cookie = createCookieNoticeRemoval()
      document.cookie = createLocaleCookieRemoval()
      window.localStorage.removeItem(INDEX_VIEW_STORAGE_KEY)
      window.localStorage.removeItem(PAGE_SIZE_STORAGE_KEY)
      window.location.reload()
      return
  }
}

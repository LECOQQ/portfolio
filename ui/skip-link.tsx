import type { Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { MAIN_CONTENT_ID } from '@/lib/main-content'

type SkipLinkProps = {
  locale: Locale
}

/**
 * The first stop of the keyboard on every page: hidden until it has the
 * focus, then a link that moves the focus past the header to the content.
 * `not-sr-only` resets the padding, so the padding is given on focus.
 */
export function SkipLink({ locale }: SkipLinkProps) {
  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="bg-site-background text-site-foreground font-identity focus-visible:ring-site-accent/60 sr-only z-[60] rounded-xl text-sm font-medium focus:not-sr-only focus:fixed focus:top-[max(1rem,env(safe-area-inset-top))] focus:left-4 focus:px-4 focus:py-2 focus-visible:ring-2 focus-visible:outline-none"
    >
      {getUiMessages(locale).navigation.skipToContent}
    </a>
  )
}

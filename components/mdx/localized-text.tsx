import { type Locale, locales } from '@/lib/i18n'
import { getUiMessages, type UiMessages } from '@/lib/i18n-messages'

// An MDX primitive does not receive the page locale: every text is rendered
// and only the one in the page language (lang on <html>) is displayed.
const SHOWN_IN_LANGUAGE: Record<Locale, string> = {
  'fr-FR': '[&:lang(fr)]:inline',
  'en-US': '[&:lang(en)]:inline',
}

type LocalizedTextProps = {
  /** Reads the text in one locale's messages: `(m) => m.editorial.note`. */
  text: (_messages: UiMessages) => string
  className?: string
}

/** A short interface text of an MDX primitive, in the language of the page. */
export function LocalizedText({ text, className }: LocalizedTextProps) {
  return (
    <>
      {locales.map((locale) => (
        <span
          key={locale}
          className={`hidden ${SHOWN_IN_LANGUAGE[locale]} ${className ?? ''}`.trim()}
        >
          {text(getUiMessages(locale))}
        </span>
      ))}
    </>
  )
}

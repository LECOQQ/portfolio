import { ContactPage } from '@/features/contact/ui/contact-page'
import { ENGLISH_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

export const metadata = createPageMetadata({
  title: 'Contact, discuss a project or request my CV',
  description:
    'An idea to bring to life, a question about my work, a request for my CV or simply a hello: here is how to get in touch with me.',
  canonical: '/contact/',
  translatedLocales: locales,
  locale: ENGLISH_LOCALE,
})

export default function EnglishContactRoute() {
  return (
    <FallbackContent contentLocale={ENGLISH_LOCALE}>
      <ContactPage locale={ENGLISH_LOCALE} />
    </FallbackContent>
  )
}

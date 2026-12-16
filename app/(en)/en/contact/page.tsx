import { ContactPage } from '@/features/contact/ui/contact-page'
import { ENGLISH_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

export const metadata = createPageMetadata({
  title: 'Contact',
  description:
    'To discuss a project, talk about my work or simply say hello, feel free to get in touch.',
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

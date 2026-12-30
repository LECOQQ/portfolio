import { ContactPage } from '@/features/contact/ui/contact-page'
import { DEFAULT_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

export const metadata = createPageMetadata({
  title: 'Contact, parler d’un projet ou demander mon CV',
  description:
    'Une idée à concrétiser, une question sur mes travaux, une demande de CV ou simplement un bonjour : voici comment me joindre.',
  canonical: '/contact/',
  translatedLocales: locales,
})

export default function FrenchContactRoute() {
  return <ContactPage locale={DEFAULT_LOCALE} />
}

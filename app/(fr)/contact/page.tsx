import { ContactPage } from '@/features/contact/ui/contact-page'
import { DEFAULT_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

export const metadata = createPageMetadata({
  title: 'Contact',
  description:
    "Pour discuter de projets, échanger sur mes travaux ou simplement dire bonjour, n'hésitez pas à me contacter.",
  canonical: '/contact/',
  translatedLocales: locales,
})

export default function FrenchContactRoute() {
  return <ContactPage locale={DEFAULT_LOCALE} />
}

import { AboutPage } from '@/features/resume/ui/about-page'
import { DEFAULT_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

export const metadata = createPageMetadata({
  title: 'Parcours, de l’embarqué à la stratégie produit',
  description:
    'Parcours, publications, distinctions et compétences de Quentin Lecoq, ingénieur et maker, de l’embarqué temps réel à la stratégie produit.',
  canonical: '/about/',
  translatedLocales: locales,
})

export default function FrenchAboutRoute() {
  return <AboutPage locale={DEFAULT_LOCALE} />
}

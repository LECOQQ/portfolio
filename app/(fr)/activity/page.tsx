import { ActivityIndex } from '@/features/activity/ui/activity-index'
import { DEFAULT_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

export const metadata = createPageMetadata({
  title: 'Sorties d’atelier',
  description:
    'Les sorties publiques récentes de mes projets, réunies dans un même journal.',
  canonical: '/activity/',
  translatedLocales: locales,
})

export default function FrenchActivityRoute() {
  return <ActivityIndex locale={DEFAULT_LOCALE} />
}

import { ActivityIndex } from '@/features/activity/ui/activity-index'
import { DEFAULT_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

export const metadata = createPageMetadata({
  title: 'Sorties d’atelier, les versions de mes projets',
  description:
    'Les dernières versions publiées de mes projets, réunies dans un même journal : la date, ce que chacune apporte et le lien vers ses notes de version.',
  canonical: '/activity/',
  translatedLocales: locales,
})

export default function FrenchActivityRoute() {
  return <ActivityIndex locale={DEFAULT_LOCALE} />
}

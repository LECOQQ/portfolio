import { ArticlesPage } from '@/features/resume/ui/articles-page'
import { DEFAULT_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

export const metadata = createPageMetadata({
  title: 'Articles de recherche en instrumentation d’essais',
  description:
    'Publications de recherche autour de l’instrumentation d’essais, du traitement embarqué et des systèmes d’acquisition de données.',
  canonical: '/articles/',
  translatedLocales: locales,
})

export default function FrenchArticlesRoute() {
  return <ArticlesPage locale={DEFAULT_LOCALE} />
}

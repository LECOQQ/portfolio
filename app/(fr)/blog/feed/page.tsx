import { BlogFeedPage } from '@/features/blog/ui/blog-feed-page'
import { DEFAULT_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

export const metadata = createPageMetadata({
  title: 'Flux RSS',
  description:
    'Adresse du flux RSS des écrits, texte complet compris, et liste des articles qu’il porte.',
  canonical: '/blog/feed/',
  translatedLocales: locales,
})

export default function FrenchBlogFeedRoute() {
  return <BlogFeedPage locale={DEFAULT_LOCALE} />
}

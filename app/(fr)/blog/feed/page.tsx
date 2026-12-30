import { BlogFeedPage } from '@/features/blog/ui/blog-feed-page'
import { DEFAULT_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

export const metadata = createPageMetadata({
  title: 'Flux RSS des écrits, en texte complet',
  description:
    'L’adresse du flux RSS à copier dans votre lecteur, pour recevoir chaque nouvel écrit en texte complet, et la liste des articles qu’il contient.',
  canonical: '/blog/feed/',
  translatedLocales: locales,
})

export default function FrenchBlogFeedRoute() {
  return <BlogFeedPage locale={DEFAULT_LOCALE} />
}

import { BlogPage } from '@/features/blog/ui/blog-page'
import { DEFAULT_LOCALE, locales } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { createPageMetadata } from '@/lib/site-config'

export const metadata = createPageMetadata({
  title: 'Écrits sur la défense, l’Europe et mes projets',
  description: getUiMessages(DEFAULT_LOCALE).blog.description,
  canonical: '/blog/',
  translatedLocales: locales,
})

export default function FrenchBlogRoute() {
  return <BlogPage locale={DEFAULT_LOCALE} />
}

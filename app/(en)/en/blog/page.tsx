import { BlogPage } from '@/features/blog/ui/blog-page'
import { ENGLISH_LOCALE, locales } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { createPageMetadata } from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

export const metadata = createPageMetadata({
  title: 'Writing on defence, Europe and my projects',
  description: getUiMessages(ENGLISH_LOCALE).blog.description,
  canonical: '/blog/',
  translatedLocales: locales,
  locale: ENGLISH_LOCALE,
})

export default function EnglishBlogRoute() {
  return (
    <FallbackContent contentLocale={ENGLISH_LOCALE}>
      <BlogPage locale={ENGLISH_LOCALE} />
    </FallbackContent>
  )
}

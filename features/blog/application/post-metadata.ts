import type { Metadata } from 'next'
import { getBlogPost, getBlogPosts } from '@/features/blog/application/posts'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

/** One static route per canonical article, shared by both locale trees. */
export function getBlogPostStaticParams(): { slug: string }[] {
  return getBlogPosts().map(({ slug }) => ({ slug }))
}

export function createBlogPostMetadata(
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): Metadata {
  const post = getBlogPost(slug, locale)

  if (!post) return {}

  return createPageMetadata({
    title: post.title,
    description: post.metaDescription ?? post.description,
    canonical: `/blog/${post.slug}/`,
    locale,
    translatedLocales: post.translatedLocales,
    type: 'article',
    publishedTime: post.publishedAt,
    ...(post.cover
      ? { image: { url: post.cover, alt: post.coverAlt ?? post.title } }
      : {}),
  })
}

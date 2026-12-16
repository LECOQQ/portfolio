import { notFound } from 'next/navigation'
import { ContentLayout } from '@/components/content-layout'
import {
  getAdjacentBlogPosts,
  getBlogPost,
} from '@/features/blog/application/posts'
import { PostNavigation } from '@/features/blog/ui/post-navigation'
import { ReaderCount } from '@/features/blog/ui/reader-count'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { createBlogPostStructuredData } from '@/lib/structured-data'
import { JsonLd } from '@/ui/json-ld'

type BlogPostPageProps = {
  slug: string
  locale?: Locale
}

/**
 * Renders one article in `locale`, falling back to the canonical locale when
 * no translation exists. Lives outside `app/` so the route files keep the
 * exact props contract Next.js validates for a page.
 */
export async function BlogPostPage({
  slug,
  locale = DEFAULT_LOCALE,
}: BlogPostPageProps) {
  const post = getBlogPost(slug, locale)

  if (!post) notFound()

  const adjacentPosts = getAdjacentBlogPosts(slug, locale)

  // `contentBasename` carries the locale suffix (`<slug>.en`) when the
  // requested locale has a translation.
  const { default: PostContent } = await import(
    `../../../content/blog/${post.contentBasename}.mdx`
  )

  return (
    <ContentLayout
      locale={locale}
      title={post.displayTitle}
      description={post.description}
      meta={
        <>
          {`${post.typeLabel} · ${post.publishedAtLabel} · ${post.readingTimeLabel}`}
          <ReaderCount slug={post.slug} locale={locale} />
        </>
      }
      back={{
        href: localizePath('/blog', locale),
        label: getUiMessages(locale).blog.backToIndex,
      }}
      {...(post.cover
        ? {
            cover: {
              src: post.cover,
              alt: post.coverAlt ?? '',
              ...(post.coverFocus ? { focus: post.coverFocus } : {}),
            },
          }
        : {})}
      footer={<PostNavigation {...adjacentPosts} locale={locale} />}
    >
      <JsonLd data={createBlogPostStructuredData(post, locale)} />
      <PostContent />
    </ContentLayout>
  )
}

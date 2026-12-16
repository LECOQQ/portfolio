import type { Metadata } from 'next'
import {
  createBlogPostMetadata,
  getBlogPostStaticParams,
} from '@/features/blog/application/post-metadata'
import { getBlogPost } from '@/features/blog/application/posts'
import { BlogPostPage } from '@/features/blog/ui/blog-post-page'
import { DEFAULT_LOCALE, ENGLISH_LOCALE } from '@/lib/i18n'
import { FallbackContent } from '@/ui/fallback-content'

type RouteProps = {
  params: Promise<{ slug: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return getBlogPostStaticParams()
}

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const { slug } = await params

  return createBlogPostMetadata(slug, ENGLISH_LOCALE)
}

export default async function EnglishBlogPostRoute({ params }: RouteProps) {
  const { slug } = await params
  // A translated post is rendered in English: declaring the French fallback
  // language on it would lie to assistive technologies and search engines.
  const contentLocale =
    getBlogPost(slug, ENGLISH_LOCALE)?.contentLocale ?? DEFAULT_LOCALE

  return (
    <FallbackContent contentLocale={contentLocale}>
      {await BlogPostPage({ slug, locale: ENGLISH_LOCALE })}
    </FallbackContent>
  )
}

import type { Metadata } from 'next'
import {
  createBlogPostMetadata,
  getBlogPostStaticParams,
} from '@/features/blog/application/post-metadata'
import { BlogPostPage } from '@/features/blog/ui/blog-post-page'
import { DEFAULT_LOCALE } from '@/lib/i18n'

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

  return createBlogPostMetadata(slug, DEFAULT_LOCALE)
}

export default async function FrenchBlogPostRoute({ params }: RouteProps) {
  const { slug } = await params

  return await BlogPostPage({ slug, locale: DEFAULT_LOCALE })
}

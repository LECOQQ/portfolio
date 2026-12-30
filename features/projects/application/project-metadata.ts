import type { Metadata } from 'next'
import {
  getProject,
  getProjects,
} from '@/features/projects/application/projects'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

/** One static route per canonical project sheet, shared by both locale trees. */
export function getProjectStaticParams(): { slug: string }[] {
  return getProjects().map(({ slug }) => ({ slug }))
}

export function createProjectMetadata(
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): Metadata {
  const project = getProject(slug, locale)

  if (!project) return {}

  return createPageMetadata({
    title: project.metaTitle ?? project.title,
    description: project.metaDescription ?? project.description,
    canonical: `/projects/${project.slug}/`,
    locale,
    translatedLocales: project.translatedLocales,
    type: 'article',
    publishedTime: project.publishedAt,
    ...(project.cover
      ? {
          image: { url: project.cover, alt: project.coverAlt ?? project.title },
        }
      : {}),
  })
}

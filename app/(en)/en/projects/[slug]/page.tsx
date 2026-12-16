import type { Metadata } from 'next'
import {
  createProjectMetadata,
  getProjectStaticParams,
} from '@/features/projects/application/project-metadata'
import { getProject } from '@/features/projects/application/projects'
import { ProjectPage } from '@/features/projects/ui/project-page'
import { DEFAULT_LOCALE, ENGLISH_LOCALE } from '@/lib/i18n'
import { FallbackContent } from '@/ui/fallback-content'

type RouteProps = {
  params: Promise<{ slug: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return getProjectStaticParams()
}

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const { slug } = await params

  return createProjectMetadata(slug, ENGLISH_LOCALE)
}

export default async function EnglishProjectRoute({ params }: RouteProps) {
  const { slug } = await params
  // A translated sheet is rendered in English: declaring the French fallback
  // language on it would lie to assistive technologies and search engines.
  const contentLocale =
    getProject(slug, ENGLISH_LOCALE)?.contentLocale ?? DEFAULT_LOCALE

  return (
    <FallbackContent contentLocale={contentLocale}>
      {await ProjectPage({ slug, locale: ENGLISH_LOCALE })}
    </FallbackContent>
  )
}

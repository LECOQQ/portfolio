import type { Metadata } from 'next'
import {
  createProjectMetadata,
  getProjectStaticParams,
} from '@/features/projects/application/project-metadata'
import { ProjectPage } from '@/features/projects/ui/project-page'
import { DEFAULT_LOCALE } from '@/lib/i18n'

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

  return createProjectMetadata(slug, DEFAULT_LOCALE)
}

export default async function FrenchProjectRoute({ params }: RouteProps) {
  const { slug } = await params

  return await ProjectPage({ slug, locale: DEFAULT_LOCALE })
}

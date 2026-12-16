import { notFound } from 'next/navigation'
import { getProject } from '@/features/projects/application/projects'
import { ProjectDashboard } from '@/features/projects/ui/project-dashboard'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

type ProjectPageProps = {
  slug: string
  locale?: Locale
}

/**
 * Renders one project sheet in `locale`, falling back to the canonical locale
 * when no translation exists. Lives outside `app/` so the route files keep the
 * exact props contract Next.js validates for a page.
 */
export async function ProjectPage({
  slug,
  locale = DEFAULT_LOCALE,
}: ProjectPageProps) {
  const project = getProject(slug, locale)

  if (!project) notFound()

  // `contentBasename` carries the locale suffix (`<slug>.en`) when the sheet
  // is translated, and falls back to the canonical basename otherwise.
  const { default: ProjectContent } = await import(
    `../../../content/projects/${project.contentBasename}.mdx`
  )

  return (
    <ProjectDashboard project={project} locale={locale}>
      <ProjectContent />
    </ProjectDashboard>
  )
}

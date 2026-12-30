import { ProjectsPage } from '@/features/projects/ui/projects-page'
import { ENGLISH_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

export const metadata = createPageMetadata({
  title: 'Open source and self-hosted projects',
  description:
    'A selection of products, experiments and infrastructure I build to learn, test and turn ideas into working systems.',
  canonical: '/projects/',
  translatedLocales: locales,
  locale: ENGLISH_LOCALE,
})

export default function EnglishProjectsRoute() {
  return (
    <FallbackContent contentLocale={ENGLISH_LOCALE}>
      <ProjectsPage locale={ENGLISH_LOCALE} />
    </FallbackContent>
  )
}

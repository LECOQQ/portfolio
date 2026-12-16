import { ProjectsPage } from '@/features/projects/ui/projects-page'
import { DEFAULT_LOCALE, ENGLISH_LOCALE } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

export const metadata = createPageMetadata({
  title: 'Projects',
  description:
    'A selection of products, experiments and infrastructure I build to learn, test and turn ideas into working systems.',
  canonical: '/projects/',
  locale: ENGLISH_LOCALE,
})

export default function EnglishProjectsRoute() {
  return (
    // The chrome is English but the catalogue is still served as French
    // content (ADR-008).
    <FallbackContent contentLocale={DEFAULT_LOCALE}>
      <ProjectsPage locale={ENGLISH_LOCALE} />
    </FallbackContent>
  )
}

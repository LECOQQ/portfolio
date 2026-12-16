import { ProjectsPage } from '@/features/projects/ui/projects-page'
import { DEFAULT_LOCALE } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

export const metadata = createPageMetadata({
  title: 'Projets',
  description:
    'Une sélection de produits, expérimentations et infrastructures que je construis pour apprendre, tester et transformer des idées en systèmes concrets.',
  canonical: '/projects/',
})

export default function FrenchProjectsRoute() {
  return <ProjectsPage locale={DEFAULT_LOCALE} />
}

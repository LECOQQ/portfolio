import { ProjectsPage } from '@/features/projects/ui/projects-page'
import { DEFAULT_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

export const metadata = createPageMetadata({
  title: 'Projets open source et self-hosted',
  description:
    'Une sélection de produits, expérimentations et infrastructures que je construis pour apprendre, tester et transformer des idées en systèmes concrets.',
  canonical: '/projects/',
  translatedLocales: locales,
})

export default function FrenchProjectsRoute() {
  return <ProjectsPage locale={DEFAULT_LOCALE} />
}

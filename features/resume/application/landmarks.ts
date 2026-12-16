import { getEducation } from '@/features/resume/application/education'
import { publications } from '@/features/resume/application/publications'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

export type LandmarkInterestIcon = 'terminal' | 'book-open' | 'hexagon'

export type LandmarkInterest = {
  id: string
  icon: LandmarkInterestIcon
  title: string
  description: string
}

const editorial: Record<
  Locale,
  { eyebrow: string; description: string; interests: LandmarkInterest[] }
> = {
  'fr-FR': {
    eyebrow: 'repères',
    description: 'Formation, publications et à-côtés.',
    interests: [
      {
        id: 'self-hosting',
        icon: 'terminal',
        title: 'Self-hosting',
        description: 'Héberger mes services et automatiser mon infrastructure.',
      },
      {
        id: 'reading',
        icon: 'book-open',
        title: 'Lectures',
        description: 'Histoire, Stratégie, Science-Fiction et Technologie.',
      },
      {
        id: 'strategy-games',
        icon: 'hexagon',
        title: 'Jeux de stratégie',
        description: '4X, Grande Stratégie, RTS.',
      },
    ],
  },
  'en-US': {
    eyebrow: 'landmarks',
    description: 'Education, papers and side interests.',
    interests: [
      {
        id: 'self-hosting',
        icon: 'terminal',
        title: 'Self-hosting',
        description:
          'Hosting my own services and automating my infrastructure.',
      },
      {
        id: 'reading',
        icon: 'book-open',
        title: 'Reading',
        description: 'History, strategy, science fiction and technology.',
      },
      {
        id: 'strategy-games',
        icon: 'hexagon',
        title: 'Strategy games',
        description: '4X, grand strategy, RTS.',
      },
    ],
  },
}

/**
 * Editorial selection for the About page's landmarks section. Full resume
 * datasets remain canonical; this module only chooses what the preview shows.
 * Publications keep their published English titles in both locales.
 */
export function getLandmarks(locale: Locale = DEFAULT_LOCALE) {
  const education = getEducation(locale)

  return {
    ...editorial[locale],
    degrees: education.filter((entry) => entry.type === 'degree'),
    additionalPrograms: education.filter(
      (entry) => entry.id === 'ihedn-cycle-jeunes-2025',
    ),
    latestPublications: publications.slice(0, 2),
  }
}

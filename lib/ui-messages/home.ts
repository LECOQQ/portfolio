import type { Locale } from '@/lib/i18n'

export type HomeMessages = {
  overview: string
  quickContacts: string
  shortcuts: string
  recentExperiences: string
  endCtaEyebrow: string
  endCtaBody: readonly string[]
}

export const home = {
  'fr-FR': {
    overview: 'Aperçu du portfolio',
    quickContacts: 'Contacts rapides',
    shortcuts: 'Raccourcis',
    recentExperiences: 'Expériences professionnelles récentes',
    endCtaEyebrow: 'Une idée à concrétiser ?',
    endCtaBody: [
      'Je construis des produits, outils et systèmes autour de problèmes concrets.',
    ],
  },
  'en-US': {
    overview: 'Portfolio overview',
    quickContacts: 'Quick contacts',
    shortcuts: 'Shortcuts',
    recentExperiences: 'Recent professional experience',
    endCtaEyebrow: 'An idea to bring to life?',
    endCtaBody: [
      'I build products, tools and systems around concrete problems.',
    ],
  },
} as const satisfies Record<Locale, HomeMessages>

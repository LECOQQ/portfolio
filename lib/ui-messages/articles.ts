import type { Locale } from '@/lib/i18n'

export type ArticlesMessages = {
  eyebrow: string
  title: string
  intro: string
  yearColumn: string
  paperColumn: string
  filterByConference: string
  allConferences: string
  sortByYear: string
  newest: string
  oldest: string
  pdf: string
}

export const articles = {
  'fr-FR': {
    eyebrow: 'Recherche & conférences',
    title: 'Articles de recherche',
    intro:
      'Quatre articles présentés en conférences internationales, sur l’instrumentation d’essais en vol, le traitement embarqué et l’acquisition de données.',
    yearColumn: 'Année',
    paperColumn: 'Publication',
    filterByConference: 'Filtrer par conférence',
    allConferences: 'Toutes',
    sortByYear: 'Trier par année',
    newest: 'Plus récentes',
    oldest: 'Plus anciennes',
    pdf: 'PDF',
  },
  'en-US': {
    eyebrow: 'Research & conferences',
    title: 'Research papers',
    intro:
      'Four papers presented at international conferences, on flight test instrumentation, embedded processing and data acquisition.',
    yearColumn: 'Year',
    paperColumn: 'Paper',
    filterByConference: 'Filter by conference',
    allConferences: 'All',
    sortByYear: 'Sort by year',
    newest: 'Newest',
    oldest: 'Oldest',
    pdf: 'PDF',
  },
} as const satisfies Record<Locale, ArticlesMessages>

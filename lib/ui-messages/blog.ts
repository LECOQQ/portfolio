import type { Locale } from '@/lib/i18n'

export type BlogMessages = {
  tableColumns: {
    date: string
    title: string
    type: string
    readingTime: string
  }
  eyebrow: string
  title: string
  intro: string
  /** The blog's description in the feed and in the page metadata. */
  description: string
  rssLabel: string
  feedPage: {
    eyebrow: string
    address: string
    copyLabel: string
    copied: string
    copiedShort: string
    copyFailed: string
  }
  featured: string
  readFeatured: string
  readArticle: string
  allArticles: string
  searchLabel: string
  searchPlaceholder: string
  filterByType: string
  allTypes: string
  sortByDate: string
  newest: string
  oldest: string
  catalogue: string
  /** Plural forms of the result counter, picked through `Intl.PluralRules`. */
  countOne: string
  countOther: string
  /** Plural forms of the reader count, `{count}` being the formatted number. */
  readersOne: string
  readersOther: string
  empty: string
  backToIndex: string
  articleNavigation: string
  previousArticle: string
  nextArticle: string
  endCtaEyebrow: string
  endCtaBody: readonly string[]
}

export const blog = {
  'fr-FR': {
    tableColumns: {
      date: 'Date',
      title: 'Titre',
      type: 'Type',
      readingTime: 'Lecture',
    },
    eyebrow: 'Carnet de recherche',
    title: 'Écrits',
    intro:
      'Notes, explorations et retours d’expérience sur mes travaux récents et mes sujets d’intérêt.',
    description:
      'Essais et retours d’expérience : l’autonomie stratégique de l’Europe, la guerre des drones et les coulisses de mes projets open source.',
    rssLabel: 'S’abonner au flux RSS',
    feedPage: {
      eyebrow: 'Flux RSS',
      address: 'Adresse du flux',
      copyLabel: 'Copier l’adresse du flux',
      copied: 'Adresse du flux copiée dans le presse-papiers.',
      copiedShort: 'Copié',
      copyFailed: 'Copie impossible, sélectionnez l’adresse manuellement.',
    },
    featured: 'À la une',
    readFeatured: 'Lire l’article à la une',
    readArticle: 'Lire l’article',
    allArticles: 'Tous les articles',
    searchLabel: 'Rechercher un article',
    searchPlaceholder: 'Rechercher un article…',
    filterByType: 'Filtrer par type',
    allTypes: 'Tous',
    sortByDate: 'Trier par date de publication',
    newest: 'Plus récents',
    oldest: 'Plus anciens',
    catalogue: 'Catalogue des écrits',
    countOne: 'article',
    countOther: 'articles',
    readersOne: '{count} lecteur',
    readersOther: '{count} lecteurs',
    empty: 'Aucun article ne correspond à ces critères.',
    backToIndex: 'Retour aux écrits',
    articleNavigation: 'Navigation entre les articles',
    previousArticle: 'Article précédent',
    nextArticle: 'Article suivant',
    endCtaEyebrow: 'La conversation continue',
    endCtaBody: [
      'D’autres notes et articles sont en préparation.',
      'Un sujet vous parle ou mérite d’être creusé ?',
    ],
  },
  'en-US': {
    tableColumns: {
      date: 'Date',
      title: 'Title',
      type: 'Type',
      readingTime: 'Reading time',
    },
    eyebrow: 'Research notebook',
    title: 'Writing',
    intro:
      'Notes, explorations and field reports on my recent work and the subjects I follow.',
    description:
      "Essays and field reports: Europe's strategic autonomy, war in the age of drones, and what goes on behind my open source projects.",
    rssLabel: 'Subscribe to the RSS feed',
    feedPage: {
      eyebrow: 'RSS feed',
      address: 'Feed address',
      copyLabel: 'Copy the feed address',
      copied: 'Feed address copied to the clipboard.',
      copiedShort: 'Copied',
      copyFailed: 'Copy failed. Select the address manually.',
    },
    featured: 'Featured',
    readFeatured: 'Read the featured article',
    readArticle: 'Read article',
    allArticles: 'All articles',
    searchLabel: 'Search articles',
    searchPlaceholder: 'Search articles…',
    filterByType: 'Filter by type',
    allTypes: 'All',
    sortByDate: 'Sort by publication date',
    newest: 'Newest',
    oldest: 'Oldest',
    catalogue: 'Writing catalogue',
    countOne: 'article',
    countOther: 'articles',
    readersOne: '{count} reader',
    readersOther: '{count} readers',
    empty: 'No article matches these criteria.',
    backToIndex: 'Back to writing',
    articleNavigation: 'Navigation between articles',
    previousArticle: 'Previous article',
    nextArticle: 'Next article',
    endCtaEyebrow: 'The conversation continues',
    endCtaBody: [
      'More notes and articles are on the way.',
      'Is there a subject you would like me to dig into?',
    ],
  },
} as const satisfies Record<Locale, BlogMessages>

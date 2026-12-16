import type { Locale } from '@/lib/i18n'

export type CommonMessages = {
  tableOfContents: string
  contactMe: string
  indexView: {
    group: string
    cards: string
    table: string
  }
  pagination: {
    label: string
    /** Template with an `{items}` placeholder: the size dropdown's name. */
    pageSize: string
    /** Visible label before the size dropdown. */
    pageSizeLabel: string
    previous: string
    next: string
    /** Template with a `{page}` placeholder. */
    page: string
  }
}

export const common = {
  'fr-FR': {
    indexView: { group: 'Affichage', cards: 'Cartes', table: 'Tableau' },
    pagination: {
      label: 'Pagination',
      pageSize: '{items} par page',
      pageSizeLabel: 'Par page',
      previous: 'Page précédente',
      next: 'Page suivante',
      page: 'Page {page}',
    },
    tableOfContents: 'Sommaire',
    contactMe: 'Me contacter',
  },
  'en-US': {
    indexView: { group: 'Layout', cards: 'Cards', table: 'Table' },
    pagination: {
      label: 'Pagination',
      pageSize: '{items} per page',
      pageSizeLabel: 'Per page',
      previous: 'Previous page',
      next: 'Next page',
      page: 'Page {page}',
    },
    tableOfContents: 'Table of contents',
    contactMe: 'Contact me',
  },
} as const satisfies Record<Locale, CommonMessages>

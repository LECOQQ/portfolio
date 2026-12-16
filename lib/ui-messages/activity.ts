import type { Locale } from '@/lib/i18n'

export type ActivityMessages = {
  title: string
  subtitle: string
  allActivity: string
  listLabel: string
  indexEyebrow: string
  indexTitle: string
  indexIntro: string
  indexListLabel: string
  indexEmpty: string
  countOne: string
  countOther: string
  version: string
  patchOne: string
  patchOther: string
  allProjects: string
  filterByProject: string
  catalogue: string
  tableColumns: {
    date: string
    release: string
    project: string
    version: string
  }
}

export const activity = {
  'fr-FR': {
    title: 'sorties d’atelier',
    subtitle: 'Dernières choses sorties de l’établi.',
    allActivity: 'Toutes les sorties',
    listLabel: 'Dernières sorties publiques',
    indexEyebrow: 'Journal public',
    indexTitle: 'Sorties d’atelier',
    indexIntro:
      'L’atelier tourne. Voilà ce qui en sort, version après version : ce qui arrive, ce qui change, et ce qui marche enfin.',
    indexListLabel: 'Toutes les sorties publiques',
    indexEmpty: 'Aucune sortie publique recensée pour l’instant.',
    countOne: 'sortie',
    countOther: 'sorties',
    version: 'version',
    patchOne: 'correctif',
    patchOther: 'correctifs',
    allProjects: 'Tout',
    filterByProject: 'Filtrer par projet',
    catalogue: 'Catalogue des sorties',
    tableColumns: {
      date: 'Date',
      release: 'Sortie',
      project: 'Projet',
      version: 'Version',
    },
  },
  'en-US': {
    title: 'from the workshop',
    subtitle: 'Latest things off the workbench.',
    allActivity: 'All releases',
    listLabel: 'Latest public releases',
    indexEyebrow: 'Public log',
    indexTitle: 'From the workshop',
    indexIntro:
      'The workshop is running. Here is what comes out of it, version after version: what lands, what changes, and what finally works.',
    indexListLabel: 'All public releases',
    indexEmpty: 'No public release recorded yet.',
    countOne: 'release',
    countOther: 'releases',
    version: 'version',
    patchOne: 'fix',
    patchOther: 'fixes',
    allProjects: 'All',
    filterByProject: 'Filter by project',
    catalogue: 'Release catalogue',
    tableColumns: {
      date: 'Date',
      release: 'Release',
      project: 'Project',
      version: 'Version',
    },
  },
} as const satisfies Record<Locale, ActivityMessages>

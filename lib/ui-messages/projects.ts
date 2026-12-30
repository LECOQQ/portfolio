import type { Locale } from '@/lib/i18n'

export type ProjectsMessages = {
  tableColumns: {
    project: string
    type: string
    status: string
    version: string
    date: string
  }
  eyebrow: string
  title: string
  intro: string
  featured: string
  viewFeatured: string
  viewProject: string
  allProjects: string
  allTypes: string
  allStatuses: string
  filterByType: string
  filterByStatus: string
  catalogue: string
  countOne: string
  countOther: string
  empty: string
  backToIndex: string
  viewCode: string
  /** `{project}` stands for the name of the project. */
  viewSite: string
  why: string
  screens: string
  guides: string
  decisions: string
  figures: string
  underTheHood: string
  behindTheScenes: string
  latestReleases: string
  releaseCount: string
  latestPrefix: string
  /** Label of the star count, with `{forge}` filled in with the forge's name. */
  stars: string
  playDemo: string
  pauseDemo: string
  since: string
  readArticle: string
  learnMore: string
  previousDecision: string
  nextDecision: string
  slideOf: string
  endCtaEyebrow: string
  endCtaBody: readonly string[]
}

export const projects = {
  'fr-FR': {
    tableColumns: {
      project: 'Projet',
      type: 'Type',
      status: 'Statut',
      version: 'Version',
      date: 'Date',
    },
    eyebrow: 'Atelier numérique',
    title: 'Projets',
    intro:
      'Projets, expérimentations et side projects que je mène, ou que j’ai pu mener.',
    featured: 'À la une',
    viewFeatured: 'Voir le projet à la une',
    viewProject: 'Voir le projet',
    allProjects: 'Tous les projets',
    allTypes: 'Tous',
    allStatuses: 'Tous les statuts',
    filterByType: 'Filtrer par type',
    filterByStatus: 'Filtrer par statut',
    catalogue: 'Catalogue des projets',
    countOne: 'projet',
    countOther: 'projets',
    empty: 'Aucun projet ne correspond à ces critères.',
    backToIndex: 'Retour aux projets',
    viewCode: 'Voir le code',
    viewSite: 'Voir le site',
    why: 'Pourquoi',
    screens: 'L’interface',
    guides: 'Par où commencer',
    decisions: 'Les choix',
    figures: 'En chiffres',
    underTheHood: 'Sous le capot',
    behindTheScenes: 'Coulisses',
    latestReleases: 'Dernières sorties',
    releaseCount: 'Versions publiées',
    latestPrefix: 'dernière : ',
    stars: 'Étoiles {forge}',
    playDemo: 'Lire la démo',
    pauseDemo: 'Mettre la démo en pause',
    since: 'Depuis',
    readArticle: 'Lire l’article',
    learnMore: 'En apprendre plus',
    previousDecision: 'Choix précédent',
    nextDecision: 'Choix suivant',
    slideOf: '{index} sur {total}',
    endCtaEyebrow: 'La suite est en cours',
    endCtaBody: [
      'D’autres idées et projets sont en cours.',
      'Certains finiront ici, d’autres resteront peut-être dans l’atelier.',
    ],
  },
  'en-US': {
    tableColumns: {
      project: 'Project',
      type: 'Type',
      status: 'Status',
      version: 'Version',
      date: 'Date',
    },
    eyebrow: 'Digital workshop',
    title: 'Projects',
    intro: 'Projects, experiments and side projects I am running, or have run.',
    featured: 'Featured',
    viewFeatured: 'View featured project',
    viewProject: 'View project',
    allProjects: 'All projects',
    allTypes: 'All',
    allStatuses: 'All statuses',
    filterByType: 'Filter by type',
    filterByStatus: 'Filter by status',
    catalogue: 'Project catalogue',
    countOne: 'project',
    countOther: 'projects',
    empty: 'No project matches these filters.',
    backToIndex: 'Back to projects',
    viewCode: 'View code',
    viewSite: 'Want to learn more about {project}?',
    why: 'Why',
    screens: 'The interface',
    guides: 'Where to start',
    decisions: 'The choices',
    figures: 'In numbers',
    underTheHood: 'Under the hood',
    behindTheScenes: 'Behind the scenes',
    latestReleases: 'Latest releases',
    releaseCount: 'Releases',
    latestPrefix: 'latest: ',
    stars: '{forge} stars',
    playDemo: 'Play the demo',
    pauseDemo: 'Pause the demo',
    since: 'Since',
    readArticle: 'Read the article',
    learnMore: 'Learn more',
    previousDecision: 'Previous choice',
    nextDecision: 'Next choice',
    slideOf: '{index} of {total}',
    endCtaEyebrow: 'More is under way',
    endCtaBody: [
      'Other ideas and projects are in progress.',
      'Some will end up here, others may stay in the workshop.',
    ],
  },
} as const satisfies Record<Locale, ProjectsMessages>

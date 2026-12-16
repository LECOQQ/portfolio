import type { Locale } from '@/lib/i18n'

export type AboutMessages = {
  journeyEyebrow: string
  journeyTitle: string
  journeyIntro: string
  readArticle: string
  viewAbstract: string
  journeyChapters: string
  skillDomains: string
  additionalTraining: string
  degreesHeading: string
  degreesLabel: string
  achievementsLabel: string
  interestsLabel: string
  latestPublications: string
  explorePublications: string
  outsideWork: string
  endCtaEyebrow: string
  endCtaBody: readonly string[]
}

export const about = {
  'fr-FR': {
    journeyEyebrow: 'parcours',
    journeyTitle: 'Du système au produit',
    journeyIntro:
      'Quelques étapes qui m’ont conduit de l’ingénierie embarquée à la construction de produits et de nouvelles activités.',
    readArticle: 'Lire l’article',
    viewAbstract: 'Voir l’abstract',
    journeyChapters: 'Trois chapitres du parcours professionnel',
    skillDomains: 'Domaines de compétences',
    additionalTraining: 'Formation complémentaire',
    degreesHeading: 'Formations & Programmes',
    degreesLabel: 'Diplômes principaux',
    achievementsLabel: 'Distinctions et chiffres clés',
    interestsLabel: 'Centres d’intérêt',
    latestPublications: 'Dernières publications',
    explorePublications: 'Explorer les publications',
    outsideWork: 'En dehors du travail',
    endCtaEyebrow: 'Travaillons ensemble',
    endCtaBody: [
      'Un projet, une idée ou simplement envie d’échanger ?',
      'Le parcours donne le contexte, la conversation fait le reste.',
    ],
  },
  'en-US': {
    journeyEyebrow: 'journey',
    journeyTitle: 'From systems to products',
    journeyIntro:
      'A few steps that took me from embedded engineering to building products and new ventures.',
    readArticle: 'Read the paper',
    viewAbstract: 'View the abstract',
    journeyChapters: 'Three chapters of the professional journey',
    skillDomains: 'Skill domains',
    additionalTraining: 'Additional training',
    degreesHeading: 'Education & Programs',
    degreesLabel: 'Main degrees',
    achievementsLabel: 'Awards and key figures',
    interestsLabel: 'Interests',
    latestPublications: 'Latest publications',
    explorePublications: 'Explore the publications',
    outsideWork: 'Outside work',
    endCtaEyebrow: 'Let us work together',
    endCtaBody: [
      'A project, an idea, or simply the urge to talk it through?',
      'The résumé gives the context, the conversation does the rest.',
    ],
  },
} as const satisfies Record<Locale, AboutMessages>

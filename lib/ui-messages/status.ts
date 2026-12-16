import type { Locale } from '@/lib/i18n'

export type StatusMessages = {
  unexpectedEyebrow: string
  unexpectedTitle: string
  unexpectedDescription: string
  retry: string
  notFoundTitle: string
  notFoundDescription: string
  notFoundEyebrow: string
  notFoundHeading: string
  notFoundBody: string
  backHome: string
}

export const status = {
  'fr-FR': {
    unexpectedEyebrow: 'Erreur inattendue',
    unexpectedTitle: 'Signal interrompu',
    unexpectedDescription:
      'Un incident temporaire empêche l’affichage de cette page. Vous pouvez réessayer ou revenir à l’accueil.',
    retry: 'Réessayer',
    notFoundTitle: 'Page introuvable',
    notFoundDescription:
      'La page demandée n’existe pas ou n’est plus accessible.',
    notFoundEyebrow: 'Erreur 404',
    notFoundHeading: 'Hors des cartes',
    notFoundBody:
      'Cette page n’existe pas, a été déplacée ou n’est plus accessible. Revenons à un point de repère connu.',
    backHome: 'Retour à l’accueil',
  },
  'en-US': {
    unexpectedEyebrow: 'Unexpected error',
    unexpectedTitle: 'Signal interrupted',
    unexpectedDescription:
      'A temporary issue is preventing this page from loading. You can try again or return home.',
    retry: 'Try again',
    notFoundTitle: 'Page not found',
    notFoundDescription:
      'The requested page does not exist or is no longer available.',
    notFoundEyebrow: 'Error 404',
    notFoundHeading: 'Off the map',
    notFoundBody:
      'This page does not exist, has moved, or is no longer available. Let’s return to a known point.',
    backHome: 'Back home',
  },
} as const satisfies Record<Locale, StatusMessages>

import type { Locale } from '@/lib/i18n'

export type NavigationMessages = {
  label: string
  home: string
  projects: string
  blog: string
  about: string
  contact: string
  openMenu: string
  closeMenu: string
  skipToContent: string
}

export const navigation = {
  'fr-FR': {
    label: 'Navigation principale',
    home: 'Accueil',
    projects: 'Projets',
    blog: 'Écrits',
    about: 'À propos',
    contact: 'Contact',
    openMenu: 'Ouvrir le menu',
    closeMenu: 'Fermer le menu',
    skipToContent: 'Aller au contenu',
  },
  'en-US': {
    label: 'Main navigation',
    home: 'Home',
    projects: 'Projects',
    blog: 'Writing',
    about: 'About',
    contact: 'Contact',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    skipToContent: 'Skip to main content',
  },
} as const satisfies Record<Locale, NavigationMessages>

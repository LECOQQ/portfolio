import type { Locale } from '@/lib/i18n'

export type FooterMessages = {
  legalNavigation: string
  externalLinks: string
  privacy: string
  rss: string
  rssTooltip: string
  designedBy: string
  builtWith: string
}

export const footer = {
  'fr-FR': {
    legalNavigation: 'Informations légales',
    externalLinks: 'Liens externes',
    privacy: 'Confidentialité & Mentions légales',
    rss: 'Flux RSS',
    rssTooltip: 'Suivre les nouveaux articles par flux RSS',
    designedBy: 'Designé & développé par Quentin Lecoq, 2026.',
    builtWith: 'Construit avec Next.js, MDX & TailwindCSS. Self-hosted.',
  },
  'en-US': {
    legalNavigation: 'Legal information',
    externalLinks: 'External links',
    privacy: 'Privacy & Legal notice',
    rss: 'RSS feed',
    rssTooltip: 'Follow new articles through the RSS feed',
    designedBy: 'Designed & developed by Quentin Lecoq, 2026.',
    builtWith: 'Built with Next.js, MDX & TailwindCSS. Self-hosted.',
  },
} as const satisfies Record<Locale, FooterMessages>

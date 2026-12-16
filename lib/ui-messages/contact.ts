import type { Locale } from '@/lib/i18n'

export type ContactMessages = {
  faqLabel: string
  emailLabel: string
  copyEmail: string
  copiedShort: string
  copied: string
  copyFailed: string
  networks: string
}

export const contact = {
  'fr-FR': {
    faqLabel: 'Questions fréquentes',
    emailLabel: 'E-mail',
    copyEmail: 'Copier l’adresse e-mail',
    copiedShort: 'Copié',
    copied: 'Adresse copiée dans le presse-papiers.',
    copyFailed: 'Copie impossible, sélectionnez l’adresse manuellement.',
    networks: 'Réseaux',
  },
  'en-US': {
    faqLabel: 'Frequently asked questions',
    emailLabel: 'Email',
    copyEmail: 'Copy email address',
    copiedShort: 'Copied',
    copied: 'Address copied to the clipboard.',
    copyFailed: 'Copy failed. Select the address manually.',
    networks: 'Networks',
  },
} as const satisfies Record<Locale, ContactMessages>

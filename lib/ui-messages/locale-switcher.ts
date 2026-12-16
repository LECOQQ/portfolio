import type { Locale } from '@/lib/i18n'

export type LocaleSwitcherMessages = {
  label: string
}

export const localeSwitcher = {
  'fr-FR': {
    label: 'Changer de langue',
  },
  'en-US': {
    label: 'Change language',
  },
} as const satisfies Record<Locale, LocaleSwitcherMessages>

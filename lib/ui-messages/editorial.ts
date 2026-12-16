import type { Locale } from '@/lib/i18n'

export type EditorialMessages = {
  keyTakeaways: string
  note: string
  warning: string
  footnotes: string
  footnoteBack: string
}

export const editorial = {
  'fr-FR': {
    keyTakeaways: 'À retenir',
    note: 'Note',
    warning: 'Attention',
    footnotes: 'Notes',
    footnoteBack: 'Retour à l’appel de note',
  },
  'en-US': {
    keyTakeaways: 'Key takeaway',
    note: 'Note',
    warning: 'Warning',
    footnotes: 'Notes',
    footnoteBack: 'Back to reference',
  },
} as const satisfies Record<Locale, EditorialMessages>

import type { Locale } from '@/lib/i18n'

export type CookieNoticeMessages = {
  title: string
  text: string
  close: string
}

export const cookieNotice = {
  'fr-FR': {
    title: 'Cookies',
    text: 'Ce site mesure son audience de façon anonyme, sans cookie de suivi.',
    close: 'Fermer',
  },
  'en-US': {
    title: 'Cookies',
    text: 'This site measures its audience anonymously, without tracking cookies.',
    close: 'Close',
  },
} as const satisfies Record<Locale, CookieNoticeMessages>

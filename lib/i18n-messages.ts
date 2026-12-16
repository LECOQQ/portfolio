import { locales, type Locale } from './i18n.ts'
import {
  navigation,
  type NavigationMessages,
} from './ui-messages/navigation.ts'
import {
  localeSwitcher,
  type LocaleSwitcherMessages,
} from './ui-messages/locale-switcher.ts'
import { activity, type ActivityMessages } from './ui-messages/activity.ts'
import { footer, type FooterMessages } from './ui-messages/footer.ts'
import {
  cookieNotice,
  type CookieNoticeMessages,
} from './ui-messages/cookie-notice.ts'
import {
  resumeRequest,
  type ResumeRequestMessages,
} from './ui-messages/resume-request.ts'
import { common, type CommonMessages } from './ui-messages/common.ts'
import { home, type HomeMessages } from './ui-messages/home.ts'
import { blog, type BlogMessages } from './ui-messages/blog.ts'
import { projects, type ProjectsMessages } from './ui-messages/projects.ts'
import { articles, type ArticlesMessages } from './ui-messages/articles.ts'
import { editorial, type EditorialMessages } from './ui-messages/editorial.ts'
import { about, type AboutMessages } from './ui-messages/about.ts'
import { contact, type ContactMessages } from './ui-messages/contact.ts'
import { status, type StatusMessages } from './ui-messages/status.ts'

export type UiMessages = {
  navigation: NavigationMessages
  localeSwitcher: LocaleSwitcherMessages
  activity: ActivityMessages
  footer: FooterMessages
  cookieNotice: CookieNoticeMessages
  resumeRequest: ResumeRequestMessages
  common: CommonMessages
  home: HomeMessages
  blog: BlogMessages
  projects: ProjectsMessages
  articles: ArticlesMessages
  editorial: EditorialMessages
  about: AboutMessages
  contact: ContactMessages
  status: StatusMessages
}

const forLocale = (locale: Locale): UiMessages => ({
  navigation: navigation[locale],
  localeSwitcher: localeSwitcher[locale],
  activity: activity[locale],
  footer: footer[locale],
  cookieNotice: cookieNotice[locale],
  resumeRequest: resumeRequest[locale],
  common: common[locale],
  home: home[locale],
  blog: blog[locale],
  projects: projects[locale],
  articles: articles[locale],
  editorial: editorial[locale],
  about: about[locale],
  contact: contact[locale],
  status: status[locale],
})

const messages = Object.fromEntries(
  locales.map((locale) => [locale, forLocale(locale)]),
) as Record<Locale, UiMessages>

export function getUiMessages(locale: Locale): UiMessages {
  return messages[locale]
}

/** Fills `{placeholder}` slots in a message template. */
export function formatMessage(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  )
}

/**
 * Picks a plural form through `Intl.PluralRules`, which already knows that
 * French counts zero as singular and English does not.
 */
export function pluralize(
  locale: Locale,
  count: number,
  forms: { one: string; other: string },
): string {
  return new Intl.PluralRules(locale).select(count) === 'one'
    ? forms.one
    : forms.other
}

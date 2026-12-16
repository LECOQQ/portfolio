import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { siteConfig } from '@/lib/site-config'

export type ContactSocial = {
  icon: 'github' | 'gitea' | 'linkedin' | 'makerworld'
  label: string
  href: string
  analyticsChannel: string
}

export type ContactFaqItem = {
  question: string
  answer: string
}

export type Contact = {
  eyebrow: string
  title: string
  description: string
  location: string
  email: string | undefined
  socials: ContactSocial[]
  faq: ContactFaqItem[]
}

const contact: Record<Locale, Contact> = {
  'fr-FR': {
    eyebrow: 'Contact',
    title: 'Écrivez-moi',
    description:
      'Toujours partant pour échanger autour de software, de data, de défense ou de projets entrepreneuriaux.',
    location: 'Île-de-France · À distance · Français, anglais',
    email: siteConfig.contactEmail,
    socials: [
      {
        icon: 'github',
        label: 'GitHub',
        href: siteConfig.profiles.github,
        analyticsChannel: 'github',
      },
      {
        icon: 'gitea',
        label: 'Gitea',
        href: siteConfig.profiles.gitea,
        analyticsChannel: 'gitea',
      },
      {
        icon: 'linkedin',
        label: 'LinkedIn',
        href: siteConfig.profiles.linkedin,
        analyticsChannel: 'linkedin',
      },
      {
        icon: 'makerworld',
        label: 'MakerWorld',
        href: siteConfig.profiles.makerWorld,
        analyticsChannel: 'makerworld',
      },
    ],
    faq: [
      {
        question: 'Pour quels sujets me contacter ?',
        answer:
          'Produits numériques, prototypage, logiciel, data, systèmes self-hosted, agents, ou projets entrepreneuriaux à structurer.',
      },
      {
        question: 'Sous quelle forme pouvons-nous collaborer ?',
        answer:
          'Une mission ponctuelle, un prototype à monter, ou un projet entrepreneurial à explorer ensemble.',
      },
    ],
  },
  'en-US': {
    eyebrow: 'Contact',
    title: 'Write to me',
    description:
      'Always up for a chat about software, data, defence or entrepreneurial projects.',
    location: 'Île-de-France · Remote · French, English',
    email: siteConfig.contactEmail,
    socials: [
      {
        icon: 'github',
        label: 'GitHub',
        href: siteConfig.profiles.github,
        analyticsChannel: 'github',
      },
      {
        icon: 'gitea',
        label: 'Gitea',
        href: siteConfig.profiles.gitea,
        analyticsChannel: 'gitea',
      },
      {
        icon: 'linkedin',
        label: 'LinkedIn',
        href: siteConfig.profiles.linkedin,
        analyticsChannel: 'linkedin',
      },
      {
        icon: 'makerworld',
        label: 'MakerWorld',
        href: siteConfig.profiles.makerWorld,
        analyticsChannel: 'makerworld',
      },
    ],
    faq: [
      {
        question: 'What should you contact me about?',
        answer:
          'Digital products, prototyping, software, data, self-hosted systems, agents, or entrepreneurial projects that need structure.',
      },
      {
        question: 'How could we work together?',
        answer:
          'A one-off assignment, a prototype to build, or an entrepreneurial project to explore together.',
      },
    ],
  },
}

export function getContact(locale: Locale = DEFAULT_LOCALE): Contact {
  return contact[locale]
}

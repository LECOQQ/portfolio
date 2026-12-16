import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { siteConfig } from '@/lib/site-config'

export type DashboardHeroContactIcon =
  'github' | 'gitea' | 'linkedin' | 'makerworld' | 'mail'

export type DashboardHeroContact = {
  icon: DashboardHeroContactIcon
  label: string
  href: string
  external: boolean
  /** Umami event channel of the click. */
  analyticsChannel?: string
}

export type DashboardHero = {
  photo: { src: string; alt: string }
  contacts: DashboardHeroContact[]
}

/**
 * Name split across two display lines, e.g. first name / last name.
 * Both are rendered in lowercase so small-caps keeps every letter
 * uniform in size, instead of growing a capitalized leading letter.
 */
export type DashboardIntroName = {
  lead: string
  accent: string
}

export type DashboardIntroCta = {
  label: string
  href: string
}

export type DashboardIntro = {
  eyebrow: string
  name: DashboardIntroName
  pitch: string
  currentRole: string
  sideProjects: string
  ctas: DashboardIntroCta[]
}

export type DashboardOverviewCardVariant =
  'experiences' | 'projects' | 'writings'

export type DashboardOverviewCard = {
  variant: DashboardOverviewCardVariant
  title: string
  cta: DashboardIntroCta
}

export type Dashboard = {
  hero: DashboardHero
  intro: DashboardIntro
  overview: DashboardOverviewCard[]
}

const dashboard: Record<Locale, Dashboard> = {
  'fr-FR': {
    hero: {
      photo: {
        src: '/images/identity/quentin-lecoq.webp',
        alt: 'Portrait de Quentin Lecoq',
      },
      contacts: [
        {
          icon: 'github',
          label: 'GitHub',
          href: siteConfig.profiles.github,
          external: true,
          analyticsChannel: 'github',
        },
        {
          icon: 'gitea',
          label: 'Gitea',
          href: siteConfig.profiles.gitea,
          external: true,
          analyticsChannel: 'gitea',
        },
        {
          icon: 'linkedin',
          label: 'LinkedIn',
          href: siteConfig.profiles.linkedin,
          external: true,
          analyticsChannel: 'linkedin',
        },
        {
          icon: 'makerworld',
          label: 'MakerWorld',
          href: siteConfig.profiles.makerWorld,
          external: true,
          analyticsChannel: 'makerworld',
        },
        {
          icon: 'mail',
          label: 'E-mail',
          href: siteConfig.contactEmail
            ? `mailto:${siteConfig.contactEmail}`
            : '/contact',
          external: false,
          analyticsChannel: 'email',
        },
      ],
    },
    intro: {
      eyebrow: 'software eats complexity',
      name: {
        lead: 'quentin',
        accent: 'lecoq',
      },
      pitch: 'Ingénieur. Maker. Lanceur compulsif de projets.',
      currentRole: 'De jour, je développe Mesh chez Safran.',
      sideProjects:
        'Le reste du temps, j’explore l’agentique et l’open source. Certains projets sont même terminés.',
      ctas: [
        { label: 'Voir les projets', href: '/projects' },
        { label: 'Lire les écrits', href: '/blog' },
        { label: 'En apprendre plus sur moi', href: '/about' },
      ],
    },
    overview: [
      {
        variant: 'experiences',
        title: 'expériences récentes',
        cta: { label: 'Voir le parcours complet', href: '/about' },
      },
      {
        variant: 'projects',
        title: 'projets sélectionnés',
        cta: { label: 'Tous les projets', href: '/projects' },
      },
      {
        variant: 'writings',
        title: 'derniers écrits',
        cta: { label: 'Tous les écrits', href: '/blog' },
      },
    ],
  },
  'en-US': {
    hero: {
      photo: {
        src: '/images/identity/quentin-lecoq.webp',
        alt: 'Portrait of Quentin Lecoq',
      },
      contacts: [
        {
          icon: 'github',
          label: 'GitHub',
          href: siteConfig.profiles.github,
          external: true,
          analyticsChannel: 'github',
        },
        {
          icon: 'gitea',
          label: 'Gitea',
          href: siteConfig.profiles.gitea,
          external: true,
          analyticsChannel: 'gitea',
        },
        {
          icon: 'linkedin',
          label: 'LinkedIn',
          href: siteConfig.profiles.linkedin,
          external: true,
          analyticsChannel: 'linkedin',
        },
        {
          icon: 'makerworld',
          label: 'MakerWorld',
          href: siteConfig.profiles.makerWorld,
          external: true,
          analyticsChannel: 'makerworld',
        },
        {
          icon: 'mail',
          label: 'Email',
          href: siteConfig.contactEmail
            ? `mailto:${siteConfig.contactEmail}`
            : '/contact',
          external: false,
          analyticsChannel: 'email',
        },
      ],
    },
    intro: {
      eyebrow: 'software eats complexity',
      name: {
        lead: 'quentin',
        accent: 'lecoq',
      },
      pitch: 'Engineer. Maker. Compulsive project starter.',
      currentRole: 'By day, I build Mesh at Safran.',
      sideProjects:
        'The rest of the time, I explore agentic AI and open source. Some projects even get finished.',
      ctas: [
        { label: 'See the projects', href: '/projects' },
        { label: 'Read the writing', href: '/blog' },
        { label: 'Learn more about me', href: '/about' },
      ],
    },
    overview: [
      {
        variant: 'experiences',
        title: 'recent experiences',
        cta: { label: 'See the full journey', href: '/about' },
      },
      {
        variant: 'projects',
        title: 'selected projects',
        cta: { label: 'All projects', href: '/projects' },
      },
      {
        variant: 'writings',
        title: 'latest writing',
        cta: { label: 'All writing', href: '/blog' },
      },
    ],
  },
}

export function getDashboard(locale: Locale = DEFAULT_LOCALE): Dashboard {
  return dashboard[locale]
}

import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

export type AboutHeroAchievementIcon = 'award' | 'lightbulb' | 'book-open'

export type AboutHeroAchievement = {
  id: string
  icon: AboutHeroAchievementIcon
  /** Headline figure, e.g. "Top 5" or "6". Rendered as a title. */
  value: string
  label: string
}

export type AboutHero = {
  eyebrow: string
  /** Big hero title - edit freely, it's just a headline, not structured data. */
  title: string
  /** Intro paragraph lines, each rendered on its own line - edit freely alongside `title`. */
  body: string[]
  photo: { src: string; alt: string }
  achievements: AboutHeroAchievement[]
}

export type About = {
  hero: AboutHero
}

/**
 * Editorial content of the About page hero, per locale. `title` and `body`
 * are the two fields meant to be tweaked on the fly - everything else
 * (experiences, education, publications…) lives in its own resume module.
 */
const about: Record<Locale, About> = {
  'fr-FR': {
    hero: {
      eyebrow: 'à propos',
      title: 'Du signal au produit',
      body: [
        'J’aime construire et expérimenter pour comprendre.',
        'Quand le problème le mérite, j’essaye d’en faire un produit.',
      ],
      photo: {
        src: '/images/identity/pro-1.webp',
        alt: 'Portrait de Quentin Lecoq',
      },
      achievements: [
        {
          id: 'mesh-intrapreneurship',
          icon: 'award',
          value: 'Lauréat',
          label: 'We Love Intrapreneurs S7',
        },
        {
          id: 'invention-declarations',
          icon: 'lightbulb',
          value: '7',
          label: 'Inventions déclarées',
        },
        {
          id: 'conference-papers',
          icon: 'book-open',
          value: '4',
          label: 'Publications internationales',
        },
      ],
    },
  },
  'en-US': {
    hero: {
      eyebrow: 'about',
      title: 'From signal to product',
      body: [
        'I like building and experimenting to understand.',
        'When the problem deserves it, I try to turn it into a product.',
      ],
      photo: {
        src: '/images/identity/pro-1.webp',
        alt: 'Portrait of Quentin Lecoq',
      },
      achievements: [
        {
          id: 'mesh-intrapreneurship',
          icon: 'award',
          value: 'Winner',
          label: 'We Love Intrapreneurs S7',
        },
        {
          id: 'invention-declarations',
          icon: 'lightbulb',
          value: '7',
          label: 'Invention disclosures',
        },
        {
          id: 'conference-papers',
          icon: 'book-open',
          value: '4',
          label: 'International publications',
        },
      ],
    },
  },
}

export function getAbout(locale: Locale = DEFAULT_LOCALE): About {
  return about[locale]
}

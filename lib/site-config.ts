import type { Metadata } from 'next'
import {
  DEFAULT_LOCALE,
  localeConfig,
  locales,
  localizePath,
  type Locale,
} from '@/lib/i18n'

export const siteConfig = {
  url: 'https://quentinlecoq.fr',
  name: 'Quentin Lecoq',
  jobTitle: 'Product & Platform builder',
  rssPath: '/blog/rss.xml',
  socialImage: {
    url: '/images/identity/quentin-lecoq.webp',
    width: 1200,
    height: 1200,
    alt: 'Quentin Lecoq',
  },
  profiles: {
    linkedin:
      process.env.NEXT_PUBLIC_LINKEDIN_URL || 'https://www.linkedin.com',
    github: process.env.NEXT_PUBLIC_GITHUB_URL || 'https://github.com',
    gitea: process.env.NEXT_PUBLIC_GITEA_URL || 'https://gitea.com',
    makerWorld:
      process.env.NEXT_PUBLIC_MAKERWORLD_URL || 'https://makerworld.com',
  },
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL,
} as const

const localizedSiteConfig = {
  'fr-FR': {
    homeTitle: `${siteConfig.name} - ${siteConfig.jobTitle}, open source et self-hosted`,
    description:
      'Maker par goût, software par métier, self-hosted par principe.',
    metaDescription:
      'Maker par goût, software par métier, self-hosted par principe. Mes projets open source, mes écrits et mon parcours, de l’embarqué à la stratégie produit.',
    applicationName: `${siteConfig.name} - Portfolio`,
  },
  'en-US': {
    homeTitle: `${siteConfig.name} - ${siteConfig.jobTitle}, open source and self-hosted`,
    description:
      'Maker by passion, software by trade, self-hosted by principle.',
    metaDescription:
      'Maker by passion, software by trade, self-hosted by principle. My open source projects, my writing and my path, from embedded systems to product strategy.',
    applicationName: `${siteConfig.name}'s Portfolio`,
  },
} as const satisfies Record<
  Locale,
  {
    homeTitle: string
    /** The motto, as the structured data and llms.txt quote it. */
    description: string
    /** The motto and what the site holds, for the search results. */
    metaDescription: string
    applicationName: string
  }
>

export { FULLY_TRANSLATED_ROUTES } from '@/lib/routes'

export const configuredProfileUrls = [
  process.env.NEXT_PUBLIC_LINKEDIN_URL,
  process.env.NEXT_PUBLIC_GITHUB_URL,
  process.env.NEXT_PUBLIC_GITEA_URL,
  process.env.NEXT_PUBLIC_MAKERWORLD_URL,
].filter((url): url is string => Boolean(url))

// A page kept out of the index still lets crawlers follow its links.
export const NOT_INDEXED_ROBOTS = { index: false, follow: true } as const

type PageMetadataOptions = {
  title: string
  description: string
  canonical: string
  type?: 'website' | 'article'
  publishedTime?: string
  image?: {
    url: string
    alt: string
  }
  locale?: Locale
  translatedLocales?: readonly Locale[]
}

export function createPageMetadata({
  title,
  description,
  canonical,
  type = 'website',
  publishedTime,
  image = siteConfig.socialImage,
  locale = DEFAULT_LOCALE,
  translatedLocales = [DEFAULT_LOCALE],
}: PageMetadataOptions): Metadata {
  const isTranslated = translatedLocales.includes(locale)
  const contentLocale = isTranslated ? locale : DEFAULT_LOCALE
  const resolvedCanonical = localizePath(canonical, contentLocale)
  const rssPath = localizePath(siteConfig.rssPath, contentLocale)
  const languageAlternates = Object.fromEntries(
    translatedLocales.map((translatedLocale) => [
      translatedLocale,
      localizePath(canonical, translatedLocale),
    ]),
  )
  const socialTitle = `${title} - ${siteConfig.name}`
  const openGraph = {
    title: socialTitle,
    description,
    url: resolvedCanonical,
    siteName: siteConfig.name,
    locale: localeConfig[contentLocale].openGraphLocale,
    images: [image],
    ...(type === 'article'
      ? {
          type: 'article' as const,
          authors: [siteConfig.name],
          ...(publishedTime ? { publishedTime } : {}),
        }
      : { type: 'website' as const }),
  }

  return {
    title,
    description,
    alternates: {
      canonical: resolvedCanonical,
      languages: languageAlternates,
      types: {
        'application/rss+xml': rssPath,
      },
    },
    // Always explicit: every page states its own robots, so a French fallback
    // is noindexed whatever the root layout says.
    robots: isTranslated
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
          },
        }
      : NOT_INDEXED_ROBOTS,
    openGraph,
    twitter: {
      card:
        image.url === siteConfig.socialImage.url
          ? 'summary'
          : 'summary_large_image',
      title: socialTitle,
      description,
      images: [image.url],
    },
  }
}

export function createRootMetadata(locale: Locale): Metadata {
  const localized = localizedSiteConfig[locale]
  // The home page is translated in both locales, so each one is canonical to
  // itself. Pages below this layout declare their own metadata.
  const canonical = localizePath('/', locale)

  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: localized.homeTitle,
      template: `%s - ${siteConfig.name}`,
    },
    description: localized.metaDescription,
    applicationName: localized.applicationName,
    authors: [{ name: siteConfig.name, url: siteConfig.url }],
    creator: siteConfig.name,
    publisher: siteConfig.name,
    alternates: {
      canonical,
      languages: Object.fromEntries(
        locales.map((alternate) => [alternate, localizePath('/', alternate)]),
      ),
      types: {
        'application/rss+xml': localizePath(siteConfig.rssPath, locale),
      },
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
      },
    },
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: 'any' },
        {
          url: '/favicons/favicon-16x16.png',
          sizes: '16x16',
          type: 'image/png',
        },
        {
          url: '/favicons/favicon-32x32.png',
          sizes: '32x32',
          type: 'image/png',
        },
        {
          url: '/favicons/favicon-192x192.png',
          sizes: '192x192',
          type: 'image/png',
        },
        {
          url: '/favicons/favicon-512x512.png',
          sizes: '512x512',
          type: 'image/png',
        },
      ],
      shortcut: '/favicon.ico',
      apple: [
        {
          url: '/favicons/apple-touch-icon.png',
          sizes: '180x180',
          type: 'image/png',
        },
      ],
    },
    openGraph: {
      type: 'website',
      locale: localeConfig[locale].openGraphLocale,
      url: canonical,
      siteName: siteConfig.name,
      title: siteConfig.name,
      description: localized.description,
      images: [{ ...siteConfig.socialImage }],
    },
    twitter: {
      card: 'summary',
      title: siteConfig.name,
      description: localized.description,
      images: [siteConfig.socialImage.url],
    },
  }
}

export function getLocalizedSiteDescription(locale: Locale): string {
  return localizedSiteConfig[locale].description
}

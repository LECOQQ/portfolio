import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { JsonLd } from '@/ui/json-ld'
import {
  configuredProfileUrls,
  getLocalizedSiteDescription,
  siteConfig,
} from '@/lib/site-config'

function getStructuredData(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${siteConfig.url}/#person`,
        name: siteConfig.name,
        url: siteConfig.url,
        image: `${siteConfig.url}/images/identity/quentin-lecoq.webp`,
        jobTitle: siteConfig.jobTitle,
        sameAs: configuredProfileUrls,
      },
      {
        '@type': 'WebSite',
        '@id': `${siteConfig.url}/#website`,
        url: siteConfig.url,
        name: siteConfig.name,
        description: getLocalizedSiteDescription(locale),
        inLanguage: locale,
        publisher: {
          '@id': `${siteConfig.url}/#person`,
        },
      },
    ],
  }
}

type StructuredDataProps = {
  locale?: Locale
}

export function StructuredData({
  locale = DEFAULT_LOCALE,
}: StructuredDataProps) {
  return <JsonLd data={getStructuredData(locale)} />
}

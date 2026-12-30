import type { Metadata } from 'next'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { metadata as aboutMetadata } from '@/app/(en)/en/about/page'
import { metadata as activityMetadata } from '@/app/(en)/en/activity/page'
import { metadata as articlesMetadata } from '@/app/(en)/en/articles/page'
import { generateMetadata as generateBlogPostMetadata } from '@/app/(en)/en/blog/[slug]/page'
import { metadata as blogMetadata } from '@/app/(en)/en/blog/page'
import { metadata as blogFeedMetadata } from '@/app/(en)/en/blog/feed/page'
import { metadata as contactMetadata } from '@/app/(en)/en/contact/page'
import { metadata as privacyMetadata } from '@/app/(en)/en/privacy/page'
import { generateMetadata as generateProjectMetadata } from '@/app/(en)/en/projects/[slug]/page'
import { metadata as projectsMetadata } from '@/app/(en)/en/projects/page'
import EnglishBlogPostPage from '@/app/(en)/en/blog/[slug]/page'
import { getBlogPosts } from '@/features/blog/application/posts'
import { getProjects } from '@/features/projects/application/projects'
import { ENGLISH_LOCALE, localizePath } from '@/lib/i18n'
import {
  createPageMetadata,
  createRootMetadata,
  FULLY_TRANSLATED_ROUTES,
} from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

describe('English fallback pages', () => {
  it('indexes every fully translated static route on its own English canonical', () => {
    const metadataByRoute = new Map<string, Metadata>([
      ['/', createRootMetadata(ENGLISH_LOCALE)],
      ['/about/', aboutMetadata],
      ['/activity/', activityMetadata],
      ['/articles/', articlesMetadata],
      ['/blog/', blogMetadata],
      ['/blog/feed/', blogFeedMetadata],
      ['/contact/', contactMetadata],
      ['/projects/', projectsMetadata],
    ])

    // Driven by the shared list, so a route can never be indexed in the
    // sitemap while its page still declares a French fallback.
    expect([...metadataByRoute.keys()]).toEqual([...FULLY_TRANSLATED_ROUTES])

    for (const [route, metadata] of metadataByRoute) {
      expect(metadata, route).toMatchObject({
        alternates: {
          canonical: localizePath(route, ENGLISH_LOCALE),
          languages: {
            'fr-FR': route,
            'en-US': localizePath(route, ENGLISH_LOCALE),
          },
        },
        robots: { index: true, follow: true },
      })
    }
  })

  it('lists only translated sheets in the English projects catalogue', () => {
    // The catalogue is indexed in English: a sheet published in French only
    // would put French content on it.
    for (const { slug, translatedLocales } of getProjects(ENGLISH_LOCALE)) {
      expect(translatedLocales, slug).toContain(ENGLISH_LOCALE)
    }
  })

  it('indexes a translated project sheet on its own English canonical', async () => {
    const project = getProjects(ENGLISH_LOCALE).find(({ translatedLocales }) =>
      translatedLocales.includes(ENGLISH_LOCALE),
    )
    expect(project).toBeDefined()

    const projectMetadata = await generateProjectMetadata({
      params: Promise.resolve({ slug: project!.slug }),
    })

    expect(projectMetadata).toMatchObject({
      alternates: {
        canonical: `/en/projects/${project!.slug}/`,
        languages: {
          'fr-FR': `/projects/${project!.slug}/`,
          'en-US': `/en/projects/${project!.slug}/`,
        },
      },
      robots: { index: true, follow: true },
    })
  })

  it('applies the ADR-008 fallback to an untranslated generated route', () => {
    // Every published sheet and post is translated today: the fallback that a
    // generated route would take is checked on the metadata it is built from.
    expect(
      createPageMetadata({
        title: 'Fiche',
        description: 'Une fiche sans traduction.',
        canonical: '/projects/fiche/',
        locale: ENGLISH_LOCALE,
        translatedLocales: ['fr-FR'],
      }),
    ).toMatchObject({
      alternates: {
        canonical: '/projects/fiche/',
        languages: { 'fr-FR': '/projects/fiche/' },
      },
      robots: { index: false, follow: true },
    })
  })

  it('indexes the translated privacy page on its own English canonical', () => {
    expect(privacyMetadata).toMatchObject({
      title: 'Privacy policy',
      alternates: {
        canonical: '/en/privacy/',
        languages: {
          'fr-FR': '/privacy/',
          'en-US': '/en/privacy/',
        },
      },
      robots: { index: true, follow: true },
    })
  })

  it('declares the language of untranslated editorial content', () => {
    render(
      <FallbackContent>
        <p>Contenu français</p>
      </FallbackContent>,
    )

    expect(screen.getByText('Contenu français').parentElement).toHaveAttribute(
      'lang',
      'fr-FR',
    )
  })

  it('indexes a translated article on its own English canonical', async () => {
    const post = getBlogPosts(ENGLISH_LOCALE).find(({ translatedLocales }) =>
      translatedLocales.includes(ENGLISH_LOCALE),
    )
    expect(post).toBeDefined()

    const metadata = await generateBlogPostMetadata({
      params: Promise.resolve({ slug: post!.slug }),
    })

    expect(metadata).toMatchObject({
      alternates: {
        canonical: `/en/blog/${post!.slug}/`,
        languages: {
          'fr-FR': `/blog/${post!.slug}/`,
          'en-US': `/en/blog/${post!.slug}/`,
        },
      },
      openGraph: { locale: 'en_US' },
      // Always explicit: createPageMetadata sets the robots of every page.
      robots: { index: true, follow: true },
    })
  })

  it('renders a translated article in English and declares its language', async () => {
    const post = getBlogPosts(ENGLISH_LOCALE).find(({ translatedLocales }) =>
      translatedLocales.includes(ENGLISH_LOCALE),
    )
    expect(post).toBeDefined()

    const { container } = render(
      await EnglishBlogPostPage({
        params: Promise.resolve({ slug: post!.slug }),
      }),
    )

    expect(container.querySelector('[lang]')).toHaveAttribute('lang', 'en-US')
    expect(
      screen.getByRole('heading', { level: 1, name: post!.title }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to writing' }),
    ).toHaveAttribute('href', '/en/blog')
  })
})

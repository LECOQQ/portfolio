import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { metadata as frenchBlogMetadata } from '@/app/(fr)/blog/page'
import { metadata as englishBlogMetadata } from '@/app/(en)/en/blog/page'
import { GET as getLlmsTxt } from '@/app/llms.txt/route'
import robots from '@/app/robots'
import sitemap from '@/app/sitemap'
import { getBlogFeed } from '@/features/blog/ui/blog-feed'
import { getLegalDocument } from '@/features/legal/application/legal'
import { getBlogPosts } from '@/features/blog/application/posts'
import { getProjects } from '@/features/projects/application/projects'
import { resetContentCaches } from '@/lib/content-collection'
import {
  createBlogPostStructuredData,
  createProjectStructuredData,
} from '@/lib/structured-data'
import {
  createPageMetadata,
  createRootMetadata,
  FULLY_TRANSLATED_ROUTES,
} from '@/lib/site-config'
import {
  DEFAULT_LOCALE,
  ENGLISH_LOCALE,
  locales,
  localizePath,
} from '@/lib/i18n'

vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>()

  return { ...actual, readdirSync: vi.fn(actual.readdirSync) }
})

describe('SEO metadata routes', () => {
  const originalLastmod = process.env.SITEMAP_LASTMOD_JSON

  afterEach(() => {
    // A mocked directory listing must not outlive its test in the caches.
    resetContentCaches()
    if (originalLastmod === undefined) {
      delete process.env.SITEMAP_LASTMOD_JSON
    } else {
      process.env.SITEMAP_LASTMOD_JSON = originalLastmod
    }
  })

  it('allows indexing and advertises the sitemap', () => {
    expect(robots()).toMatchObject({
      rules: { userAgent: '*', allow: '/' },
      sitemap: 'https://quentinlecoq.fr/sitemap.xml',
    })
  })

  it('uses the title Écrits de Quentin Lecoq for the RSS feed', () => {
    const rss = getBlogFeed().rss2()

    expect(rss).toContain('<title>Écrits de Quentin Lecoq</title>')
    expect(rss).not.toContain('<title>Quentin Lecoq - Écrits</title>')
  })

  it('serves an English feed pointing at the translated routes', () => {
    const rss = getBlogFeed(ENGLISH_LOCALE).rss2()
    const translatedPost = getBlogPosts().find(({ translatedLocales }) =>
      translatedLocales.includes(ENGLISH_LOCALE),
    )
    expect(translatedPost).toBeDefined()

    expect(rss).toContain("<title>Quentin Lecoq's writing</title>")
    expect(rss).toContain('<language>en</language>')
    expect(rss).toContain(
      '<atom:link href="https://quentinlecoq.fr/en/blog/rss.xml"',
    )
    expect(rss).toContain(
      `<link>https://quentinlecoq.fr/en/blog/${translatedPost!.slug}/</link>`,
    )
  })

  it('describes the blog alike in the feed and in the page metadata', () => {
    const pages = [
      [DEFAULT_LOCALE, frenchBlogMetadata],
      [ENGLISH_LOCALE, englishBlogMetadata],
    ] as const

    for (const [locale, page] of pages) {
      const description = page.description
      expect(description).toBeTruthy()
      expect(page.openGraph?.description).toBe(description)
      expect(getBlogFeed(locale).rss2()).toContain(
        `<description>${description}</description>`,
      )
    }
  })

  // Every article happens to be translated today, so an untranslated one is
  // made by hiding the English file of one of them from the directory listing.
  it('keeps a post without translation in the English feed, on its French page', () => {
    const files = readdirSync(join(process.cwd(), 'content/blog'))
    const translated = getBlogPosts().find(({ translatedLocales }) =>
      translatedLocales.includes(ENGLISH_LOCALE),
    )
    expect(translated).toBeDefined()
    const untranslatedSlug = translated!.slug
    resetContentCaches()
    vi.mocked(readdirSync).mockReturnValueOnce(
      files.filter(
        (file) => file !== `${untranslatedSlug}.en.mdx`,
      ) as unknown as ReturnType<typeof readdirSync>,
    )

    const rss = getBlogFeed(ENGLISH_LOCALE).rss2()

    expect(rss).toContain(
      `<link>https://quentinlecoq.fr/blog/${untranslatedSlug}/</link>`,
    )
    expect(rss).not.toContain(`/en/blog/${untranslatedSlug}/`)
    // The posts that are translated keep their English route.
    const otherSlugs = files
      .filter((file) => file.endsWith('.en.mdx'))
      .map((file) => file.replace(/\.en\.mdx$/, ''))
      .filter((slug) => slug !== untranslatedSlug)
    expect(otherSlugs.length).toBeGreaterThan(0)
    for (const slug of otherSlugs) {
      expect(rss).toContain(
        `<link>https://quentinlecoq.fr/en/blog/${slug}/</link>`,
      )
    }
    // Every post stays in the feed, whichever locale it is written in.
    expect(rss.match(/<item>/g)?.length).toBe(
      files.filter((file) => !file.endsWith('.en.mdx')).length,
    )
  })

  it('keeps canonical, RSS and social metadata aligned per page', () => {
    const metadata = createPageMetadata({
      title: 'Page test',
      description: 'Description test',
      canonical: '/page-test/',
    })

    expect(metadata).toMatchObject({
      alternates: {
        canonical: '/page-test/',
        types: { 'application/rss+xml': '/blog/rss.xml' },
      },
      openGraph: {
        title: 'Page test - Quentin Lecoq',
        description: 'Description test',
        url: '/page-test/',
      },
      twitter: {
        title: 'Page test - Quentin Lecoq',
        description: 'Description test',
      },
    })
  })

  it.each([
    [DEFAULT_LOCALE, 'open source et self-hosted'],
    [ENGLISH_LOCALE, 'open source and self-hosted'],
  ] as const)(
    'says more than a name in the %s home title',
    (locale, ending) => {
      expect(createRootMetadata(locale).title).toEqual({
        default: `Quentin Lecoq - Product & Platform builder, ${ending}`,
        template: '%s - Quentin Lecoq',
      })
    },
  )

  it('keeps untranslated English fallbacks out of the index', () => {
    const metadata = createPageMetadata({
      title: 'Page française',
      description: 'Contenu encore disponible uniquement en français.',
      canonical: '/about/',
      locale: ENGLISH_LOCALE,
    })

    expect(metadata).toMatchObject({
      alternates: {
        canonical: '/about/',
        languages: { 'fr-FR': '/about/' },
      },
      robots: { index: false, follow: true },
      openGraph: { locale: 'fr_FR', url: '/about/' },
    })
  })

  it('lists every public page with canonical URLs', () => {
    const entries = sitemap()

    expect(entries.map(({ url }) => url)).toEqual([
      ...FULLY_TRANSLATED_ROUTES.flatMap((path) =>
        locales.map(
          (locale) => `https://quentinlecoq.fr${localizePath(path, locale)}`,
        ),
      ),
      'https://quentinlecoq.fr/projects/',
      ...(getLegalDocument('privacy')?.translatedLocales ?? []).map(
        (locale) =>
          `https://quentinlecoq.fr${localizePath('/privacy/', locale)}`,
      ),
      ...getBlogPosts().flatMap(({ slug, translatedLocales }) =>
        translatedLocales.map(
          (locale) =>
            `https://quentinlecoq.fr${localizePath(`/blog/${slug}/`, locale)}`,
        ),
      ),
      ...getProjects().flatMap(({ slug, translatedLocales }) =>
        translatedLocales.map(
          (locale) =>
            `https://quentinlecoq.fr${localizePath(`/projects/${slug}/`, locale)}`,
        ),
      ),
    ])
    expect(
      entries.every(({ lastModified }) => lastModified !== undefined),
    ).toBe(true)
  })

  it('lists a translated article under both of its locales', () => {
    const translatedPost = getBlogPosts().find(({ translatedLocales }) =>
      translatedLocales.includes(ENGLISH_LOCALE),
    )
    expect(translatedPost).toBeDefined()

    const urls = sitemap().map(({ url }) => url)

    expect(urls).toContain(
      `https://quentinlecoq.fr/blog/${translatedPost!.slug}/`,
    )
    expect(urls).toContain(
      `https://quentinlecoq.fr/en/blog/${translatedPost!.slug}/`,
    )
  })

  it('maps the whole catalogue in llms.txt', async () => {
    const body = await (await getLlmsTxt()).text()

    expect(body.startsWith('# Quentin Lecoq\n')).toBe(true)
    expect(body).toContain('\n> ')
    for (const { slug } of getBlogPosts()) {
      expect(body).toContain(`https://quentinlecoq.fr/blog/${slug}/`)
    }
    for (const { slug } of getProjects()) {
      expect(body).toContain(`https://quentinlecoq.fr/projects/${slug}/`)
    }
    expect(body).toContain('https://quentinlecoq.fr/blog/rss.xml')
  })

  it('lists the translated articles under their English URL in llms.txt', async () => {
    const body = await (await getLlmsTxt()).text()
    const translated = getBlogPosts(ENGLISH_LOCALE).filter(
      ({ translatedLocales }) => translatedLocales.includes(ENGLISH_LOCALE),
    )
    expect(translated.length).toBeGreaterThan(0)

    expect(body).toContain('## English translations')
    for (const post of translated) {
      expect(body).toContain(`https://quentinlecoq.fr/en/blog/${post.slug}/`)
      expect(body).toContain(post.title)
    }
  })

  it('describes an article as a BlogPosting in the locale it is written in', () => {
    const post = getBlogPosts(ENGLISH_LOCALE).find(({ translatedLocales }) =>
      translatedLocales.includes(ENGLISH_LOCALE),
    )
    expect(post).toBeDefined()

    const graph = createBlogPostStructuredData(post!, ENGLISH_LOCALE)['@graph']
    const article = graph[0] as Record<string, unknown>
    const breadcrumb = graph[1] as { itemListElement: { name: string }[] }

    expect(article).toMatchObject({
      headline: post!.title,
      url: `https://quentinlecoq.fr/en/blog/${post!.slug}/`,
      inLanguage: 'en-US',
      datePublished: post!.publishedAt,
      author: { '@id': 'https://quentinlecoq.fr/#person' },
    })
    expect(breadcrumb.itemListElement.map(({ name }) => name)).toEqual([
      'Quentin Lecoq',
      'Writing',
      post!.title,
    ])
  })

  it('keeps a French article French even on its English fallback route', () => {
    const post = getBlogPosts(ENGLISH_LOCALE)[0]
    expect(post).toBeDefined()

    const article = createBlogPostStructuredData(
      { ...post!, contentLocale: DEFAULT_LOCALE },
      ENGLISH_LOCALE,
    )['@graph'][0] as Record<string, unknown>

    expect(article.inLanguage).toBe('fr-FR')
  })

  it('describes a project with a public repository as source code', () => {
    const project = getProjects().find(({ link }) => link)
    expect(project).toBeDefined()

    const node = createProjectStructuredData(project!, DEFAULT_LOCALE)[
      '@graph'
    ][0] as Record<string, unknown>

    expect(node).toMatchObject({
      name: project!.title,
      codeRepository: project!.link,
      inLanguage: 'fr-FR',
    })
    expect(node['@type']).toEqual(
      project!.type === 'open-source'
        ? ['SoftwareApplication', 'SoftwareSourceCode']
        : 'SoftwareSourceCode',
    )
  })

  it('types a technical article as a TechArticle as well as a BlogPosting', () => {
    const posts = getBlogPosts()
    const technical = posts.find(({ type }) => type === 'field-report')
    const editorial = posts.find(({ type }) => type === 'essay')
    expect(technical).toBeDefined()
    expect(editorial).toBeDefined()

    const typeOf = (post: (typeof posts)[number]) =>
      (
        createBlogPostStructuredData(post, DEFAULT_LOCALE)['@graph'][0] as {
          '@type': string | string[]
        }
      )['@type']

    expect(typeOf(technical!)).toEqual(['BlogPosting', 'TechArticle'])
    expect(typeOf(editorial!)).toBe('BlogPosting')
  })

  it('states a free offer only for an open-source application', () => {
    const openSource = getProjects().find(
      ({ type, link }) => type === 'open-source' && link,
    )
    expect(openSource).toBeDefined()
    // Every published project is open source today: the other kind is made
    // from a real one.
    const other = { ...openSource!, type: 'infrastructure' as const }

    const nodeOf = (project: NonNullable<typeof openSource>) =>
      createProjectStructuredData(project, DEFAULT_LOCALE)[
        '@graph'
      ][0] as Record<string, unknown>

    expect(nodeOf(openSource!).offers).toMatchObject({
      '@type': 'Offer',
      price: '0',
    })
    expect(nodeOf(other!).offers).toBeUndefined()
  })

  it('rejects incomplete generated modification dates', () => {
    process.env.SITEMAP_LASTMOD_JSON = '{}'

    expect(() => sitemap()).toThrow(
      'Missing or invalid sitemap lastmod value for /.',
    )
  })
})

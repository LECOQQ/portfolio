import { getBlogPosts } from '@/features/blog/application/posts'
import { getLegalDocument } from '@/features/legal/application/legal'
import { getProjects } from '@/features/projects/application/projects'
import {
  DEFAULT_LOCALE,
  ENGLISH_LOCALE,
  localeConfig,
  localizePath,
} from '@/lib/i18n'
import { STATIC_PAGES } from '@/lib/routes'
import { getLocalizedSiteDescription, siteConfig } from '@/lib/site-config'

function absoluteUrl(path: string): string {
  return new URL(path, siteConfig.url).toString()
}

function renderLink(path: string, name: string, description: string): string {
  return `- [${name}](${absoluteUrl(path)}): ${description}`
}

/**
 * Builds the llms.txt document (see llmstxt.org): a single Markdown map of
 * the site an assistant can read instead of crawling it. Generated from the
 * same catalogues and the same page registry as the sitemap, so it can never
 * drift from what ships.
 */
export function buildLlmsTxt(): string {
  const posts = getBlogPosts()
  const projects = getProjects()
  const privacy = getLegalDocument('privacy')
  const translatedPosts = posts.filter(({ translatedLocales }) =>
    translatedLocales.includes(ENGLISH_LOCALE),
  )
  const englishPosts = new Map(
    getBlogPosts(ENGLISH_LOCALE).map((post) => [post.slug, post]),
  )

  const sections = [
    `# ${siteConfig.name}`,
    '',
    `> ${getLocalizedSiteDescription(DEFAULT_LOCALE)} ${siteConfig.jobTitle}.`,
    '',
    `Le contenu canonique est en français, sans préfixe d'URL. Les pages ` +
      `traduites vivent sous \`${localeConfig[ENGLISH_LOCALE].prefix}\` ; ` +
      `une page non traduite y rend le contenu français et pointe sa ` +
      `canonique vers la version française.`,
    '',
    '## Écrits',
    '',
    ...posts.map((post) =>
      renderLink(`/blog/${post.slug}/`, post.title, post.description),
    ),
    '',
    '## Projets',
    '',
    ...projects.map((project) =>
      renderLink(
        `/projects/${project.slug}/`,
        project.title,
        project.description,
      ),
    ),
    '',
    '## Pages',
    '',
    ...STATIC_PAGES.flatMap(({ path, llms }) => (llms ? [{ path, llms }] : []))
      .sort((a, b) => a.llms.order - b.llms.order)
      .map(({ path, llms }) => renderLink(path, llms.name, llms.description)),
  ]

  if (translatedPosts.length > 0) {
    sections.push(
      '',
      '## English translations',
      '',
      ...translatedPosts.map((post) => {
        const english = englishPosts.get(post.slug)
        return renderLink(
          localizePath(`/blog/${post.slug}/`, ENGLISH_LOCALE),
          english?.title ?? post.title,
          english?.description ?? post.description,
        )
      }),
    )
  }

  sections.push(
    '',
    '## Optional',
    '',
    renderLink(
      siteConfig.rssPath,
      'Flux RSS',
      'Les écrits au format RSS 2.0, mis à jour à chaque publication.',
    ),
    ...(privacy
      ? [renderLink('/privacy/', privacy.title, privacy.description)]
      : []),
    '',
  )

  return sections.join('\n')
}

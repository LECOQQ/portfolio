// Relative imports with their extension: scripts/new-content.mts runs this
// module under plain Node, without the bundler that resolves `@/`.
import {
  blogPostTypeSchema,
  projectStatusSchema,
  projectTypeSchema,
  SLUG_PATTERN,
} from './content-frontmatter.ts'
import {
  DEFAULT_LOCALE,
  type Locale,
  localeConfig,
  localizeContentBasename,
  locales,
} from './i18n.ts'

export type ContentKind = 'article' | 'project'

export type ScaffoldedFile = {
  path: string
  /** Page that shows the file under `make run`. */
  route: string
  content: string
}

export type ContentScaffold = {
  files: ScaffoldedFile[]
  imagesDirectory: string
}

const COLLECTIONS = {
  article: {
    directory: 'content/blog',
    route: 'blog',
    images: 'public/images/blog',
    // Every article is written in every locale; a project page starts in the
    // canonical one only.
    locales,
  },
  project: {
    directory: 'content/projects',
    route: 'projects',
    images: 'public/images/projects',
    locales: [DEFAULT_LOCALE],
  },
} as const satisfies Record<
  ContentKind,
  {
    directory: string
    route: string
    images: string
    locales: readonly Locale[]
  }
>

function isContentKind(kind: string): kind is ContentKind {
  return Object.hasOwn(COLLECTIONS, kind)
}

// Title and description stay empty: the frontmatter schema refuses them, so
// the build names the file and both fields until they are written, and a
// skeleton never ships with a release.
function frontmatter(kind: ContentKind, slug: string, today: string): string[] {
  const images = `/images/${COLLECTIONS[kind].route}/${slug}`

  if (kind === 'article') {
    return [
      "title: ''",
      "description: ''",
      `publishedAt: '${today}'`,
      'tags: []',
      `# ${blogPostTypeSchema.options.join(', ')}`,
      "type: 'article'",
      `# cover: '${images}/<image>.webp'`,
      "# coverAlt: ''",
    ]
  }

  return [
    "title: ''",
    "description: ''",
    `publishedAt: '${today}'`,
    'stack: []',
    `# ${projectTypeSchema.options.join(', ')}`,
    "type: 'product'",
    `# ${projectStatusSchema.options.join(', ')}`,
    "status: 'in-progress'",
    "# link: 'https://…'",
    `# cover: '${images}/<image>.webp'`,
    "# coverAlt: ''",
  ]
}

/**
 * The files of a new article or project page, with a frontmatter the build
 * accepts once its title and description are written. Writes nothing.
 */
export function scaffoldContent({
  kind,
  slug,
  today,
}: {
  kind: string
  slug: string
  today: string
}): ContentScaffold {
  if (!isContentKind(kind)) {
    throw new Error(
      `Type de contenu inconnu : « ${kind} » (article ou project).`,
    )
  }
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error(
      `Slug invalide : « ${slug} » (minuscules, chiffres et tirets, par exemple mon-article).`,
    )
  }

  const collection = COLLECTIONS[kind]
  const content = [
    '---',
    ...frontmatter(kind, slug, today),
    '# Tous les champs : lib/content-frontmatter.ts',
    '---',
    '',
    '{/* Composants éditoriaux et leur MDX à copier : /dev/ui/ sous make run. */}',
    '',
  ].join('\n')

  return {
    files: collection.locales.map((locale) => ({
      path: `${collection.directory}/${localizeContentBasename(slug, locale)}.mdx`,
      route: `${localeConfig[locale].prefix}/${collection.route}/${slug}/`,
      content,
    })),
    imagesDirectory: `${collection.images}/${slug}`,
  }
}

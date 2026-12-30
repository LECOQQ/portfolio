import { z } from 'zod'

/**
 * ISO 8601 calendar date (AAAA-MM-JJ), e.g. "2026-07-04". Kept as a plain
 * string (not `z.coerce.date()`) so frontmatter stays human-readable and
 * timezone-agnostic; formatting for display happens where it's rendered.
 */
export const isoDateSchema = z.iso.date(
  'La date doit être une date du calendrier au format ISO (AAAA-MM-JJ).',
)

/**
 * Splits an MDX source into its YAML frontmatter and its body: the single
 * grammar every reader of a content file shares. The opening fence starts the
 * file and the closing one starts a line, each ended by `\n` or `\r\n`. A
 * source without a closed frontmatter has an empty `yaml` and is all body.
 */
export function splitFrontmatter(source: string): {
  yaml: string
  body: string
} {
  const match = source.match(
    /^---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n|$)([\s\S]*)$/,
  )

  return match
    ? { yaml: match[1] ?? '', body: match[2] ?? '' }
    : { yaml: '', body: source }
}

/**
 * The slug of a content file: lowercase words joined by single hyphens. The
 * collections check it when they read a file, so a document outside the
 * grammar fails the build instead of being published without the tools that
 * rely on it (reader statistics, scaffolding).
 */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const baseContentFrontmatterSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  /** What the search results show under the title, when the description of
   * the page is too short for them. The page still shows `description`. */
  metaDescription: z.string().min(1).optional(),
})

export const legalFrontmatterSchema = baseContentFrontmatterSchema.extend({
  updatedAt: isoDateSchema,
})

export const blogPostTypeSchema = z.enum([
  'article',
  'note',
  'tutorial',
  'field-report',
  'tech-watch',
  'essay',
])

export type BlogPostType = z.infer<typeof blogPostTypeSchema>

export const coverFocusSchema = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
})

export type CoverFocus = z.infer<typeof coverFocusSchema>

/**
 * `cover` skips the responsive-image pipeline (generate-responsive-images.mjs)
 * and next/image's variant loader for anything that isn't a still raster
 * format - a GIF would silently ship unresized and unbudgeted on every card
 * that renders it. Animated assets belong in the MDX body instead, via the
 * plain `<img>` MDX renders content through.
 */
const staticCoverSchema = z.string().refine((value) => !/\.gif$/i.test(value), {
  message:
    'La cover doit être une image statique (pas de .gif : le pipeline responsive ne la traite pas). Placez le GIF dans le corps du contenu.',
})

export const blogFrontmatterSchema = baseContentFrontmatterSchema.extend({
  publishedAt: isoDateSchema,
  tags: z.array(z.string()),
  type: blogPostTypeSchema,
  cover: staticCoverSchema.optional(),
  coverAlt: z.string().min(1).optional(),
  coverFocus: coverFocusSchema.optional(),
})

export const projectStatusSchema = z.enum([
  'done',
  'maintained',
  'in-progress',
  'on-hold',
])

export type ProjectStatus = z.infer<typeof projectStatusSchema>

export const projectTypeSchema = z.enum([
  'infrastructure',
  'product',
  'open-source',
  'experiment',
])

export type ProjectType = z.infer<typeof projectTypeSchema>

/**
 * A single fact tile on the project dashboard (e.g. `{ label: 'Licence',
 * value: 'MIT' }`). Deliberately just two strings, not a typed union of
 * metric kinds: indicators are authored facts, not computed metrics - the
 * static export has no runtime to compute one, and inventing plausible
 * numbers is worse than a plain fact.
 */
export const projectIndicatorSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  /** A short line under the value that says what it counts. */
  detail: z.string().min(1).optional(),
})

export type ProjectIndicator = z.infer<typeof projectIndicatorSchema>

/**
 * A visual of the sheet: its logo, its demo, the screen of a choice. Unlike
 * `cover`/`staticCoverSchema`, it is not refused when it is a GIF. Only the
 * demo shown under the sheet's header acts on that: a GIF there is rendered
 * through a plain `<img>` instead of next/image (derived from the extension at
 * render time), so it never hits the responsive-image pipeline that the
 * cover restriction protects. The logo and a decision's image always go
 * through next/image.
 */
export const projectGalleryItemSchema = z.object({
  src: z.string().min(1),
  alt: z.string().min(1),
  focus: coverFocusSchema.optional(),
})

export type ProjectGalleryItem = z.infer<typeof projectGalleryItemSchema>

/** The project at work under the sheet's header: an image, a GIF or a
 * short video, which shows `poster` until it plays. */
export const projectDemoSchema = projectGalleryItemSchema.extend({
  poster: staticCoverSchema.optional(),
})

export type ProjectDemo = z.infer<typeof projectDemoSchema>

/** A decision that shaped the project: what was chosen, what it costs, and
 * the screen that shows it. */
export const projectDecisionSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  image: projectGalleryItemSchema.optional(),
  /** Lines of a terminal drawn in place of an image: `$ ` starts a
   * command, `#` a comment. */
  terminal: z.array(z.string()).min(1).optional(),
  /** The decorative picture behind that terminal. */
  terminalBackdrop: z.string().startsWith('/images/').optional(),
  /** A visual composed in code in place of an image: `agents` puts the
   * AI clients of an MCP server around the project's logo, the server's
   * command under it and one of its tools on each wire. */
  visual: z
    .object({
      kind: z.enum(['agents']),
      alt: z.string().min(1),
      server: z.string().min(1),
      tools: z.array(z.string().min(1)).max(4).default([]),
    })
    .optional(),
})

export type ProjectDecision = z.infer<typeof projectDecisionSchema>

/** What is under the hood: one strength of the project and its proof,
 * under a short label that names the side it shows (quality, method…). */
export const projectHighlightSchema = z.object({
  label: z.string().min(1).optional(),
  title: z.string().min(1),
  body: z.string().min(1),
})

export type ProjectHighlight = z.infer<typeof projectHighlightSchema>

/** A screen of the application, shown large: its name in the application,
 * what it tells, and its picture. */
export const projectScreenSchema = z.object({
  name: z.string().min(1),
  body: z.string().min(1),
  image: projectGalleryItemSchema,
})

export type ProjectScreen = z.infer<typeof projectScreenSchema>

/** A problem a reader comes with, and the page that solves it. */
export const projectGuideSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  href: z.url(),
})

export type ProjectGuide = z.infer<typeof projectGuideSchema>

export type ProjectIllustration = NonNullable<
  z.infer<typeof projectFrontmatterSchema>['illustration']
>

export const projectFrontmatterSchema = baseContentFrontmatterSchema.extend({
  /** What the browser tab and the search results call the sheet, when its name
   * alone does not say what the project is. The page still shows `title`. */
  metaTitle: z.string().min(1).optional(),
  publishedAt: isoDateSchema,
  stack: z.array(z.string()),
  type: projectTypeSchema,
  status: projectStatusSchema,
  statusLabel: z.string().min(1).optional(),
  /** Current release, e.g. `'0.3.0'` (no leading `v` - added at render time).
   * Shown next to the status on the catalogue card and in the table; on the
   * sheet, only as the detail of the release count. Only for a project
   * without a public release
   * stream: with `releaseProject`, the version is read from the releases and
   * this field would be a second, drifting copy of the same fact. */
  version: z.string().min(1).optional(),
  /** Key of the public release stream this project publishes, i.e. the
   * `project` field its activity source carries. Drives the version, the
   * release count, the first release month and the stars of the sheet. */
  releaseProject: z.string().min(1).optional(),
  featured: z.boolean().default(false),
  /** Marks the single project shown in the /projects hero card. At most one
   * project should set this - authoring picks it explicitly rather than
   * deriving it from recency, like the blog's featured post does. */
  spotlight: z.boolean().default(false),
  /** Kept out of the catalogue, the home page, the sitemap and the built
   * pages until it has something to tell, without deleting it. */
  draft: z.boolean().default(false),
  /** Secondary "voir le code" action on the dashboard - cards and the
   * spotlight always route to `/projects/[slug]` regardless of this field. */
  link: z.string().url().optional(),
  /** The project's own site, in the language of the sheet when it has one. */
  site: z.string().url().optional(),
  /** schema.org `applicationCategory` for a distributable project, e.g.
   * `'DeveloperApplication'`. Authored, never inferred: it only ships in the
   * structured data when the author asserts it. */
  applicationCategory: z.string().min(1).optional(),
  /** Operating systems the project is actually distributed for, e.g.
   * `'Linux, macOS'`. Same rule as `applicationCategory`: declared, not
   * guessed from the stack. */
  operatingSystem: z.string().min(1).optional(),
  cover: staticCoverSchema.optional(),
  coverAlt: z.string().min(1).optional(),
  coverFocus: coverFocusSchema.optional(),
  /** Decorative backdrop the dashboard's hero `cover` floats over (e.g. a
   * wallpaper), inset with padding rather than filling the frame - purely
   * ambient, never given an accessible name. */
  coverBackdrop: staticCoverSchema.optional(),
  /** Authored facts shown as tiles on the dashboard (license, stack version,
   * safety model, ...) - never a computed or fabricated metric. */
  indicators: z.array(projectIndicatorSchema).default([]),
  /** Slug of a `content/blog/*.mdx` post that narrates the "why" and
   * lessons learned for this project. Not validated against the blog's
   * catalogue - authoring is trusted, like the rest of this frontmatter. */
  relatedPosts: z.array(z.string().min(1)).default([]),
  /** Where others pointed to the project (a newsletter, a wiki), each a
   * short label and its link, shown in the sheet's header. */
  mentions: z
    .array(z.object({ label: z.string().min(1), href: z.string().url() }))
    .default([]),
  /** The project's mascot or logo, shown beside its name on the sheet. */
  logo: projectGalleryItemSchema.optional(),
  /** A visual composed in code for a project with no screen to show:
   * `throttle` draws Waitarr slowing a client down while a film plays. It
   * stands in for the demo on the sheet and for the cover on the card. */
  illustration: z
    .object({ kind: z.enum(['throttle']), alt: z.string().min(1) })
    .optional(),
  /** The problem the project answers, as its author met it: its first line
   * leads, each line after it is one beat. */
  why: z.string().min(1).optional(),
  /** One sentence that closes the why with what the project answers. */
  whyAnswer: z.string().min(1).optional(),
  /** Visual under the sheet's header, a GIF allowed; the cover otherwise. */
  demo: projectDemoSchema.optional(),
  /** The screens of the application, large, after the why. */
  screens: z.array(projectScreenSchema).default([]),
  /** The problems it solves, each with the page that says how. */
  guides: z.array(projectGuideSchema).default([]),
  /** One sentence that opens the decisions. */
  decisionsIntro: z.string().min(1).optional(),
  decisions: z.array(projectDecisionSchema).default([]),
  /** Shown in place of the behind-the-scenes prose when present. */
  highlights: z.array(projectHighlightSchema).default([]),
})

/**
 * Validates raw MDX frontmatter (exported by remark-mdx-frontmatter as the
 * `frontmatter` binding) against the given schema. Content is authored by
 * the repository maintainer, not end users, so an invalid frontmatter is a
 * build-time content error: it throws immediately with an actionable,
 * per-field message instead of letting a malformed page render silently.
 */
export function parseFrontmatter<Schema extends z.ZodType>(
  schema: Schema,
  raw: unknown,
  sourcePath: string,
): z.infer<Schema> {
  const result = schema.safeParse(raw)

  if (!result.success) {
    const issues = result.error.issues
      .map(
        (issue) => `- ${issue.path.join('.') || '(racine)'} : ${issue.message}`,
      )
      .join('\n')

    throw new Error(`Frontmatter invalide dans ${sourcePath} :\n${issues}`)
  }

  return result.data
}

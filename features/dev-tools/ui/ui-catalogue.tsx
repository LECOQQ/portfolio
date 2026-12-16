'use client'

import { ArrowRight, Check, Copy } from 'lucide-react'
import { MAIN_CONTENT } from '@/lib/main-content'
import Link from 'next/link'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { ContentToc } from '@/components/content-toc'
import { FilterDropdown } from '@/components/filter-dropdown'
import {
  SearchField,
  SegmentedFilter,
  SortToggle,
} from '@/components/index-controls'
import { MDX_PROSE_CLASSNAME } from '@/components/mdx/prose'
import { Pagination } from '@/components/pagination'
import { ViewToggle } from '@/components/view-toggle'
import { getBlogPostTypeLabels } from '@/features/blog/application/post-types'
import type { BlogPost } from '@/features/blog/application/posts'
import { BlogIndex } from '@/features/blog/ui/blog-index'
import { BlogTable } from '@/features/blog/ui/blog-table'
import { ResumeRequestDialog } from '@/features/contact/ui/resume-request-dialog'
import {
  DEV_COMMANDS,
  type DevCommandId,
  devCommandUrl,
} from '@/features/dev-tools/application/dev-commands'
import type { EditorialSample } from '@/features/dev-tools/infrastructure/editorial-samples'
import type { ThemeColors } from '@/features/dev-tools/infrastructure/theme-colors'
import type { Project } from '@/features/projects/application/projects'
import {
  getProjectStatusLabels,
  ProjectStatusBadge,
} from '@/features/projects/ui/project-status'
import { ProjectsTable } from '@/features/projects/ui/projects-table'
import { DEFAULT_LOCALE, ENGLISH_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { DEFAULT_PAGE_SIZE, paginate } from '@/lib/pagination'
import { usePagination } from '@/lib/pagination-state'
import { CookieNoticeCard } from '@/ui/cookie-notice'
import { LocaleSwitcher } from '@/ui/locale-switcher'

const CATALOGUE_ID = 'catalogue'

const eyebrowClassName =
  'font-identity text-site-label text-xs font-semibold tracking-widest uppercase'

function ignore() {
  // A frozen state: the catalogue shows it, nothing changes it.
}

type ComponentInfo = {
  title: string
  source: string
  note?: string
  /** The palette command that shows this component in its page. */
  context?: DevCommandId
}

function ContextLink({ context }: { context?: DevCommandId | undefined }) {
  const command = DEV_COMMANDS.find((candidate) => candidate.id === context)
  if (!command) return null

  return (
    <Link
      href={devCommandUrl(command)}
      className="group/cta font-identity text-site-accent/75 hover:text-site-accent inline-flex shrink-0 items-center gap-1.5 text-sm font-medium transition-colors duration-300"
    >
      <span className="relative">
        Voir en contexte
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 left-0 h-0.5 w-0 bg-current transition-[width] duration-300 ease-out group-hover/cta:w-full motion-reduce:transition-none"
        />
      </span>
      <ArrowRight aria-hidden="true" size={15} strokeWidth={2} />
    </Link>
  )
}

function ComponentHeader({
  level,
  id,
  title,
  source,
  note,
  context,
}: ComponentInfo & { level: 2 | 3; id?: string }) {
  const Heading = level === 2 ? 'h2' : 'h3'

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <div>
          <Heading
            id={id}
            className={
              level === 2
                ? 'font-identity scroll-mt-28 text-lg font-semibold'
                : 'font-identity text-site-foreground/85 text-base font-medium'
            }
          >
            {title}
          </Heading>
          <code className="text-site-foreground/40 mt-1 block text-xs">
            {source}
          </code>
        </div>
        <ContextLink context={context} />
      </div>
      {note ? (
        <p className="text-site-foreground/50 mt-2 max-w-2xl text-sm leading-relaxed">
          {note}
        </p>
      ) : null}
    </>
  )
}

/** One component on its own row; its title is an entry of the side outline. */
function CatalogueSection({
  id,
  children,
  ...info
}: ComponentInfo & { id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-white/7 pt-8">
      <ComponentHeader level={2} id={id} {...info} />
      <div className="mt-5 flex flex-wrap items-start gap-8">{children}</div>
    </section>
  )
}

/**
 * Small components side by side under one title, so a row is not mostly
 * empty. One heading per row keeps the side outline on the row in view.
 */
function CatalogueRow({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="border-t border-white/7 pt-8">
      <h2 id={id} className="font-identity scroll-mt-28 text-lg font-semibold">
        {title}
      </h2>
      <div className="mt-6 flex flex-wrap items-start gap-x-16 gap-y-10">
        {children}
      </div>
    </section>
  )
}

function CatalogueBlock({
  children,
  ...info
}: ComponentInfo & { children: ReactNode }) {
  return (
    <div className="min-w-0">
      <ComponentHeader level={3} {...info} />
      <div className="mt-4 flex flex-wrap items-start gap-8">{children}</div>
    </div>
  )
}

function GroupHeading({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  return (
    <div className="pt-4">
      <p className={eyebrowClassName}>{title}</p>
      {children ? (
        <p className="text-site-foreground/60 mt-2 max-w-2xl text-sm leading-relaxed">
          {children}
        </p>
      ) : null}
    </div>
  )
}

const contrastFormat = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 1,
})

/** WCAG asks 4.5:1 for body text, 3:1 for large text and interface shapes. */
function contrastLabel(contrast: number) {
  const ratio = `${contrastFormat.format(contrast)}:1 sur le fond`
  if (contrast >= 4.5) return ratio
  return contrast >= 3
    ? `${ratio}, grand texte seulement`
    : `${ratio}, décor seulement`
}

function Swatch({
  value,
  name,
  details,
}: {
  value: string
  name: string
  details: string[]
}) {
  return (
    <figure className="w-40">
      <div
        className="h-14 rounded-xl border border-white/10"
        style={{ backgroundColor: value }}
      />
      <figcaption className="mt-2 text-xs leading-relaxed">
        <span className="font-identity text-site-foreground block font-medium">
          {name}
        </span>
        <span className="text-site-foreground/55 block font-mono">{value}</span>
        {details.map((detail) => (
          <span
            key={detail}
            className="text-site-foreground/45 block break-all"
          >
            {detail}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}

function State({
  label,
  wide = false,
  children,
}: {
  label: string
  wide?: boolean
  children: ReactNode
}) {
  return (
    <figure className={wide ? 'w-full' : 'max-w-full'}>
      <figcaption className="font-identity text-site-foreground/45 mb-3 text-xs tracking-[0.08em] [font-variant-caps:small-caps]">
        {label}
      </figcaption>
      {children}
    </figure>
  )
}

function NoticeCard({ locale }: { locale: Locale }) {
  const titleId = useId()
  return (
    <div className="w-[min(19rem,calc(100vw-3rem))]">
      <CookieNoticeCard
        locale={locale}
        titleId={titleId}
        onClose={ignore}
        headingLevel={3}
      />
    </div>
  )
}

/** The bar for a list of `total` items, frozen on `page`. */
function PaginationSample({ total, page }: { total: number; page: number }) {
  const slice = paginate(Array.from({ length: total }), page, DEFAULT_PAGE_SIZE)

  return (
    <Pagination
      pagination={{
        page: slice.page,
        pageCount: slice.pageCount,
        total: slice.total,
        from: slice.from,
        to: slice.to,
        pageSize: DEFAULT_PAGE_SIZE,
        goToPage: ignore,
        hrefForPage: (target) => `?page=${target}`,
        setPageSize: ignore,
      }}
      itemsLabel="articles"
    />
  )
}

const DEMO_ITEMS = Array.from(
  { length: 30 },
  (_, index) => `Élément ${index + 1}`,
)

/** A live bar over thirty items: the page in the address, the size kept. */
function PaginationDemo() {
  const pagination = usePagination(DEMO_ITEMS)

  return (
    <div>
      <ol
        aria-label="Éléments de démonstration"
        className="text-site-foreground/60 grid grid-cols-3 gap-x-6 gap-y-1 text-sm sm:grid-cols-6"
      >
        {pagination.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
      <Pagination pagination={pagination} itemsLabel="éléments" />
    </div>
  )
}

type CopyStatus = 'idle' | 'copied' | 'failed'

const copyMessages: Record<CopyStatus, string> = {
  idle: '',
  copied: 'Copié',
  failed: 'Copie impossible',
}

/** The MDX of a sample, with a button that copies it. */
function Snippet({ title, mdx }: { title: string; mdx: string }) {
  const [status, setStatus] = useState<CopyStatus>('idle')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    window.clearTimeout(timer.current)
    setStatus('idle')
    try {
      await navigator.clipboard.writeText(mdx)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
    timer.current = window.setTimeout(() => setStatus('idle'), 2000)
  }

  return (
    <div className="relative">
      <pre className="text-site-foreground/90 overflow-x-auto rounded-2xl border border-white/7 bg-white/4.5 p-4 pr-14 font-mono text-sm leading-relaxed">
        <code>{mdx}</code>
      </pre>
      <div className="absolute top-3 right-3 flex items-center gap-2">
        {/* The status sits outside the button so it is announced. */}
        <span
          role="status"
          className="font-identity text-site-foreground/55 text-xs"
        >
          {copyMessages[status]}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label={`Copier le MDX : ${title}`}
          className="bg-site-background/90 text-site-foreground/60 hover:text-site-foreground focus-visible:ring-site-accent/40 inline-flex min-h-7 min-w-7 items-center justify-center rounded-lg border border-white/10 transition-colors hover:border-white/20 focus-visible:ring-2 focus-visible:outline-none"
        >
          {status === 'copied' ? (
            <Check aria-hidden="true" size={14} />
          ) : (
            <Copy aria-hidden="true" size={14} />
          )}
        </button>
      </div>
    </div>
  )
}

export type RenderedEditorialSample = EditorialSample & {
  /** The sample file compiled by the MDX pipeline, as in an article. */
  rendered: ReactNode
}

type UiCatalogueProps = {
  posts: BlogPost[]
  projects: Project[]
  editorial: RenderedEditorialSample[]
  colors: ThemeColors
}

/**
 * Every component of the interface and of the articles on its own, in its
 * states, like a storybook inside the site (`make look PAGE=/dev/ui/` for an
 * agent). Served by app/(fr)/dev/ui/page.dev.tsx, which only `next dev`
 * knows. The side outline is the one of the articles.
 */
export function UiCatalogue({
  posts,
  projects,
  editorial,
  colors,
}: UiCatalogueProps) {
  const messages = getUiMessages(DEFAULT_LOCALE)
  const typeOptions = [
    { value: 'all', label: messages.blog.allTypes },
    ...Object.entries(getBlogPostTypeLabels(DEFAULT_LOCALE)).map(
      ([value, label]) => ({ value, label }),
    ),
  ]
  const statusOptions = [
    { value: 'all', label: messages.projects.allStatuses },
    ...Object.entries(getProjectStatusLabels(DEFAULT_LOCALE)).map(
      ([value, label]) => ({ value, label }),
    ),
  ]

  return (
    <main
      {...MAIN_CONTENT}
      className="flex-1 px-6 pt-24 pb-[clamp(1.5rem,5vw,5rem)] sm:px-10"
    >
      <ContentToc containerId={CATALOGUE_ID} />

      <div data-particle-muted className="mx-auto w-full max-w-6xl xl:pl-60">
        <header>
          <p className={eyebrowClassName}>Mode dev</p>
          <h1 className="font-identity mt-2 text-4xl font-semibold">
            Catalogue des composants
          </h1>
          <div className="text-site-foreground/60 mt-3 max-w-2xl text-sm leading-relaxed">
            <p>
              Chaque composant de l’interface et des articles, seul, dans ses
              états.
            </p>
            <p className="mt-1">
              Cmd+K (Ctrl+K) place une page du site dans un état&nbsp;; un agent
              lit ce catalogue avec <code>make look PAGE=/dev/ui/</code>.
            </p>
          </div>
        </header>

        <div
          id={CATALOGUE_ID}
          className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-14"
        >
          <GroupHeading title="Interface" />

          <CatalogueSection
            id="cookie-notice"
            title="Encart cookies"
            source="ui/cookie-notice.tsx"
            note="À la première visite, en bas à droite. S’efface seul après 8 s, en pause au survol et au focus ; la croix ou l’effacement posent le cookie fonctionnel."
            context="cookie-notice"
          >
            <State label="Français">
              <NoticeCard locale={DEFAULT_LOCALE} />
            </State>
            <State label="Anglais">
              <NoticeCard locale={ENGLISH_LOCALE} />
            </State>
          </CatalogueSection>

          <CatalogueRow id="resume-and-locale" title="Demande de CV et langue">
            <CatalogueBlock
              title="Demande de CV"
              source="features/contact/ui/resume-request-dialog.tsx"
              note="Les vrais déclencheurs : un clic ouvre le dialogue."
              context="resume-dialog"
            >
              <State label="Barre du haut">
                <ResumeRequestDialog
                  analyticsLocation="topbar"
                  variant="topbar"
                />
              </State>
              <State label="Page À propos">
                <ResumeRequestDialog analyticsLocation="about-recent-experiences" />
              </State>
            </CatalogueBlock>
            <CatalogueBlock
              title="Langue"
              source="ui/locale-switcher.tsx"
              note="Choisir une langue change celle du site."
              context="locale-en"
            >
              <State label="Français">
                <LocaleSwitcher locale={DEFAULT_LOCALE} />
              </State>
              <State label="Anglais">
                <LocaleSwitcher locale={ENGLISH_LOCALE} />
              </State>
            </CatalogueBlock>
          </CatalogueRow>

          <CatalogueRow
            id="index-controls"
            title="Filtre, affichage et statuts des index"
          >
            <CatalogueBlock
              title="Types en segments"
              source="components/index-controls.tsx"
            >
              <State label="Tous">
                <SegmentedFilter
                  label={messages.blog.filterByType}
                  value="all"
                  options={typeOptions}
                  onChange={ignore}
                />
              </State>
              <State label="Un type">
                <SegmentedFilter
                  label={messages.blog.filterByType}
                  value={typeOptions[1]?.value ?? 'all'}
                  options={typeOptions}
                  onChange={ignore}
                />
              </State>
            </CatalogueBlock>
            <CatalogueBlock
              title="Recherche et tri"
              source="components/index-controls.tsx"
              context="empty-search"
            >
              <State label="Recherche">
                <SearchField
                  label={messages.blog.searchLabel}
                  placeholder={messages.blog.searchPlaceholder}
                  value=""
                  onChange={ignore}
                />
              </State>
              <State label="Plus récents">
                <SortToggle
                  label={messages.blog.sortByDate}
                  newest={messages.blog.newest}
                  oldest={messages.blog.oldest}
                  value="newest"
                  onChange={ignore}
                />
              </State>
              <State label="Plus anciens">
                <SortToggle
                  label={messages.blog.sortByDate}
                  newest={messages.blog.newest}
                  oldest={messages.blog.oldest}
                  value="oldest"
                  onChange={ignore}
                />
              </State>
            </CatalogueBlock>
            <CatalogueBlock
              title="Menu compact"
              source="components/filter-dropdown.tsx"
            >
              <State label="Fermé">
                <FilterDropdown
                  id="catalogue-status-closed"
                  label={messages.projects.filterByStatus}
                  value="all"
                  options={statusOptions}
                  open={false}
                  onToggle={ignore}
                  onChange={ignore}
                  compact
                />
              </State>
              <State label="Ouvert">
                <div className="h-56">
                  <FilterDropdown
                    id="catalogue-status-open"
                    label={messages.projects.filterByStatus}
                    value="all"
                    options={statusOptions}
                    open
                    onToggle={ignore}
                    onChange={ignore}
                    compact
                  />
                </div>
              </State>
            </CatalogueBlock>
            <CatalogueBlock
              title="Sélecteur d’affichage"
              source="components/view-toggle.tsx"
              context="index-table"
            >
              <State label="Cartes">
                <ViewToggle
                  view="cards"
                  onChange={ignore}
                  labels={messages.common.indexView}
                />
              </State>
              <State label="Tableau">
                <ViewToggle
                  view="table"
                  onChange={ignore}
                  labels={messages.common.indexView}
                />
              </State>
            </CatalogueBlock>
            <CatalogueBlock
              title="Statuts de projet"
              source="features/projects/ui/project-status.tsx"
            >
              {Object.entries(getProjectStatusLabels(DEFAULT_LOCALE)).map(
                ([status, label]) => (
                  <State key={status} label={status}>
                    <ProjectStatusBadge
                      status={status as Project['status']}
                      label={label}
                    />
                  </State>
                ),
              )}
            </CatalogueBlock>
          </CatalogueRow>

          <CatalogueSection
            id="tables"
            title="Tableaux des index"
            source="features/blog/ui/blog-table.tsx, features/projects/ui/projects-table.tsx"
            context="index-table"
          >
            <State label="Écrits" wide>
              <BlogTable posts={posts} locale={DEFAULT_LOCALE} />
            </State>
            <State label="Projets" wide>
              <ProjectsTable projects={projects} locale={DEFAULT_LOCALE} />
            </State>
          </CatalogueSection>

          <CatalogueSection
            id="empty-index"
            title="Index sans résultat"
            source="features/blog/ui/blog-index.tsx"
            context="empty-search"
          >
            <State label="Aucun écrit" wide>
              <BlogIndex posts={[]} />
            </State>
          </CatalogueSection>

          <CatalogueSection
            id="pagination"
            title="Pagination"
            source="components/pagination.tsx"
            note="Sous chaque index : les pages au centre quand il y en a plusieurs, la taille de page à droite. Absente tant que la liste tient dans la plus petite page (6)."
          >
            <State label="Une page (10 éléments)" wide>
              <PaginationSample total={10} page={1} />
            </State>
            <State label="Première page (30)" wide>
              <PaginationSample total={30} page={1} />
            </State>
            <State label="Page du milieu (240)" wide>
              <PaginationSample total={240} page={10} />
            </State>
            <State label="En vrai (30), à manipuler" wide>
              <PaginationDemo />
            </State>
          </CatalogueSection>

          <GroupHeading title="Éditorial">
            Les composants d’un article ou d’un projet. Chaque exemple est un
            fichier MDX du dépôt rendu comme dans un article&nbsp;: le MDX copié
            donne ce rendu.
          </GroupHeading>

          {editorial.map((sample) => (
            <CatalogueSection
              key={sample.id}
              id={sample.id}
              title={sample.title}
              source={sample.source}
              note={sample.note}
            >
              <State label="Rendu" wide>
                <div
                  data-toc-ignore
                  className={`${MDX_PROSE_CLASSNAME} max-w-[66ch]`}
                >
                  {sample.rendered}
                </div>
              </State>
              <State label="MDX" wide>
                <Snippet title={sample.title} mdx={sample.mdx} />
              </State>
            </CatalogueSection>
          ))}

          <GroupHeading title="Fondations" />

          <CatalogueSection
            id="colors"
            title="Couleurs"
            source="app/globals.css"
            note="Les jetons du thème, puis les couleurs écrites en dur dans les composants (logos de technologies exclus). Contraste mesuré sur le fond : 4,5:1 pour du texte courant."
          >
            <State label="Thème" wide>
              <div className="flex flex-wrap gap-6">
                {colors.theme.map((color) => (
                  <Swatch
                    key={color.name}
                    value={color.value}
                    name={color.name}
                    details={
                      color.value === colors.background
                        ? ['le fond']
                        : [contrastLabel(color.contrast)]
                    }
                  />
                ))}
              </div>
            </State>
            <State label="En dur dans le code" wide>
              {colors.hardCoded.length === 0 ? (
                <p className="text-site-foreground/60 text-sm">
                  Aucune&nbsp;: chaque couleur passe par un jeton du thème.
                </p>
              ) : (
                <div className="flex flex-wrap gap-6">
                  {colors.hardCoded.map((color) => (
                    <Swatch
                      key={color.value}
                      value={color.value}
                      name={`${color.places.length} endroit${color.places.length > 1 ? 's' : ''}`}
                      details={[contrastLabel(color.contrast), ...color.places]}
                    />
                  ))}
                </div>
              )}
            </State>
          </CatalogueSection>
        </div>
      </div>
    </main>
  )
}

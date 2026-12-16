/** Sitemap hint of a route: how often it changes and how much it weighs. */
export type SitemapHint = {
  changeFrequency: 'weekly' | 'monthly' | 'yearly'
  priority: number
}

/**
 * How the llms.txt "Pages" section presents a page (French, the canonical
 * text). `order` is its place in that section, which reads as a reading order
 * and so differs from the sitemap's.
 */
export type LlmsEntry = { order: number; name: string; description: string }

/**
 * A static page: one that exists outside the two MDX catalogues. `path` is
 * the canonical French path; the English one is `/en` + path.
 *
 * `translated` marks a page whose interface and content are both fully
 * translated, so its English route indexes on its own canonical instead of
 * falling back to French (ADR-008). `/projects/` stays out: its English
 * route is still served as French content, though its published sheets have an
 * English version. `/privacy/`
 * is out too: it follows the translations its legal document actually has.
 *
 * `llms` is absent for a page the llms.txt document presents elsewhere.
 */
export type StaticPage = {
  path: string
  translated: boolean
  sitemap: SitemapHint
  llms?: LlmsEntry
}

/**
 * Every static page of the site: the source of the sitemap and of the llms.txt
 * "Pages" section (`features/seo/application/`). Listed in sitemap order.
 *
 * To add a page: create it in `app/(fr)` and `app/(en)/en`, add its entry
 * here, add its first segment to the two lines of the Nginx locale map
 * (`infra/nginx/default.conf.template`) and its route to
 * `scripts/generate-sitemap-lastmod.sh`. `tests/unit/routes-registry.test.ts`
 * fails until each of them agrees with this list.
 */
export const STATIC_PAGES: readonly StaticPage[] = [
  {
    path: '/',
    translated: true,
    sitemap: { changeFrequency: 'monthly', priority: 1 },
    llms: {
      order: 1,
      name: 'Accueil',
      description: 'Projets, écrits et parcours en bref.',
    },
  },
  {
    path: '/about/',
    translated: true,
    sitemap: { changeFrequency: 'monthly', priority: 0.8 },
    llms: {
      order: 2,
      name: 'À propos',
      description: 'Parcours, publications, distinctions et compétences.',
    },
  },
  {
    path: '/activity/',
    translated: true,
    sitemap: { changeFrequency: 'weekly', priority: 0.7 },
    llms: {
      order: 7,
      name: 'Sorties d’atelier',
      description: 'Journal des sorties publiques des projets.',
    },
  },
  {
    path: '/articles/',
    translated: true,
    sitemap: { changeFrequency: 'yearly', priority: 0.7 },
    llms: {
      order: 6,
      name: 'Articles de recherche',
      description: 'Publications de recherche, hébergées par leur source.',
    },
  },
  {
    path: '/blog/',
    translated: true,
    sitemap: { changeFrequency: 'weekly', priority: 0.8 },
    llms: {
      order: 4,
      name: 'Écrits',
      description: 'Catalogue des écrits, avec flux RSS.',
    },
  },
  {
    path: '/blog/feed/',
    translated: true,
    sitemap: { changeFrequency: 'yearly', priority: 0.4 },
    llms: {
      order: 5,
      name: 'Flux RSS',
      description: 'Adresse du flux RSS et liste des écrits qu’il porte.',
    },
  },
  {
    path: '/contact/',
    translated: true,
    sitemap: { changeFrequency: 'yearly', priority: 0.6 },
    llms: {
      order: 8,
      name: 'Contact',
      description: 'Prise de contact et demande de CV.',
    },
  },
  {
    path: '/projects/',
    translated: false,
    sitemap: { changeFrequency: 'weekly', priority: 0.9 },
    llms: {
      order: 3,
      name: 'Projets',
      description: 'Catalogue des projets, filtrable par type et par statut.',
    },
  },
  {
    path: '/privacy/',
    translated: false,
    sitemap: { changeFrequency: 'yearly', priority: 0.3 },
  },
]

/**
 * Canonical paths of the fully translated static routes, derived from
 * `STATIC_PAGES`. The sitemap reads the registry itself; the tests compare this
 * list with the metadata of the pages, so an entry cannot be indexed on one
 * side and a fallback on the other.
 */
export const FULLY_TRANSLATED_ROUTES = STATIC_PAGES.filter(
  ({ translated }) => translated,
).map(({ path }) => path)

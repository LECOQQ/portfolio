import type { BlogPostType } from '@/lib/content-frontmatter'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

/**
 * Editorial type labels per locale. Filtering and comparison always use the
 * frontmatter key, never the label, so a label can be reworded freely.
 */
export const BLOG_POST_TYPE_LABELS: Record<
  Locale,
  Record<BlogPostType, string>
> = {
  'fr-FR': {
    article: 'Article',
    note: 'Note',
    tutorial: 'Tutoriel',
    'field-report': "Retour d'expérience",
    'tech-watch': 'Veille',
    essay: 'Essai',
  },
  'en-US': {
    article: 'Article',
    note: 'Note',
    tutorial: 'Tutorial',
    'field-report': 'Field report',
    'tech-watch': 'Tech watch',
    essay: 'Essay',
  },
}

export function getBlogPostTypeLabels(
  locale: Locale = DEFAULT_LOCALE,
): Record<BlogPostType, string> {
  return BLOG_POST_TYPE_LABELS[locale]
}

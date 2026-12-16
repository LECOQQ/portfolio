import type { ProjectType } from '@/lib/content-frontmatter'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

const PROJECT_TYPE_LABELS_BY_LOCALE: Record<
  Locale,
  Record<ProjectType, string>
> = {
  'fr-FR': {
    infrastructure: 'Infrastructure',
    product: 'Produit',
    'open-source': 'Open-source',
    experiment: 'Expérimentation',
  },
  'en-US': {
    infrastructure: 'Infrastructure',
    product: 'Product',
    'open-source': 'Open-source',
    experiment: 'Experiment',
  },
}

export function getProjectTypeLabels(
  locale: Locale = DEFAULT_LOCALE,
): Record<ProjectType, string> {
  return PROJECT_TYPE_LABELS_BY_LOCALE[locale]
}

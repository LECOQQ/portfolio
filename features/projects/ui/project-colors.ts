import type { ProjectType } from '@/lib/content-frontmatter'

/**
 * Text color per project type, used to distinguish the type label at a
 * glance on the catalogue, the spotlight and the project sheet. Each type has
 * its own hue of the theme, distinct from the status colors and from the
 * accent, which marks what can be clicked.
 */
export const PROJECT_TYPE_ACCENT_CLASS: Record<ProjectType, string> = {
  infrastructure: 'text-slate',
  product: 'text-rose',
  'open-source': 'text-lavender',
  experiment: 'text-teal',
}

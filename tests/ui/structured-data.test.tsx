import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { getBlogPosts } from '@/features/blog/application/posts'
import { getProjects } from '@/features/projects/application/projects'
import { DEFAULT_LOCALE, ENGLISH_LOCALE } from '@/lib/i18n'
import {
  createBlogPostStructuredData,
  createProjectStructuredData,
} from '@/lib/structured-data'
import { StructuredData } from '@/ui/structured-data'

function sectionName(structuredData: { '@graph': readonly unknown[] }) {
  const breadcrumb = structuredData['@graph'][1] as {
    itemListElement: { name: string }[]
  }
  return breadcrumb.itemListElement[1]?.name
}

describe('breadcrumb section names', () => {
  it.each([
    [DEFAULT_LOCALE, 'Écrits', 'Projets'],
    [ENGLISH_LOCALE, 'Writing', 'Projects'],
  ])('name the sections in %s', (locale, blog, projects) => {
    const post = getBlogPosts(locale)[0]
    const project = getProjects()[0]
    expect(post).toBeDefined()
    expect(project).toBeDefined()

    expect(sectionName(createBlogPostStructuredData(post!, locale))).toBe(blog)
    expect(sectionName(createProjectStructuredData(project!, locale))).toBe(
      projects,
    )
  })
})

describe('StructuredData', () => {
  it('describes the person and website entities', () => {
    const { container } = render(<StructuredData />)
    const script = container.querySelector('script[type="application/ld+json"]')
    const data = JSON.parse(script?.textContent ?? '{}') as {
      '@graph'?: Array<Record<string, unknown>>
    }

    expect(data['@graph']).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          '@type': 'Person',
          name: 'Quentin Lecoq',
          url: 'https://quentinlecoq.fr',
          image: 'https://quentinlecoq.fr/images/identity/quentin-lecoq.webp',
          jobTitle: 'Product & Platform builder',
        }),
        expect.objectContaining({
          '@type': 'WebSite',
          url: 'https://quentinlecoq.fr',
        }),
      ]),
    )
  })
})

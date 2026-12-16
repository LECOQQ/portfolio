import type { Metadata } from 'next'
import { getBlogPosts } from '@/features/blog/application/posts'
import { readEditorialSamples } from '@/features/dev-tools/infrastructure/editorial-samples'
import { readThemeColors } from '@/features/dev-tools/infrastructure/theme-colors'
import { UiCatalogue } from '@/features/dev-tools/ui/ui-catalogue'
import { getProjects } from '@/features/projects/application/projects'

export const metadata: Metadata = {
  title: 'Catalogue des composants',
  robots: { index: false, follow: false },
}

// Served by next dev only: pageExtensions lists dev.tsx in development.
export default async function DevUiCatalogueRoute() {
  // Each sample is compiled by the same MDX pipeline as the articles.
  const editorial = await Promise.all(
    readEditorialSamples().map(async (sample) => {
      const { default: Sample } = await import(
        `../../../../features/dev-tools/editorial-samples/${sample.id}.mdx`
      )
      return { ...sample, rendered: <Sample /> }
    }),
  )

  return (
    <UiCatalogue
      posts={getBlogPosts()}
      projects={getProjects()}
      editorial={editorial}
      colors={readThemeColors()}
    />
  )
}

import { describe, expect, it } from 'vitest'
import { readEditorialSamples } from '@/features/dev-tools/infrastructure/editorial-samples'
import { useMDXComponents } from '@/mdx-components'

describe('editorial samples of the component catalogue', () => {
  it('show every component an article can use', () => {
    // A plain map merge, no React state: safe to call outside a component.
    const components = Object.keys(useMDXComponents({})).filter((name) =>
      /^[A-Z]/.test(name),
    )
    const samples = readEditorialSamples()

    expect(components.length).toBeGreaterThan(0)
    for (const component of components) {
      expect(
        samples.some((sample) => sample.mdx.includes(`<${component}`)),
        `no sample in features/dev-tools/editorial-samples/ uses <${component}>`,
      ).toBe(true)
    }
  })

  it('read the MDX of each sample', () => {
    for (const sample of readEditorialSamples()) {
      expect(sample.mdx, sample.id).not.toBe('')
    }
  })
})

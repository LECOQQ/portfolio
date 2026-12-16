import { describe, expect, it, vi } from 'vitest'

describe('zod under a policy without eval', () => {
  it('never probes new Function when the reader counts are parsed', async () => {
    vi.resetModules()
    const probe = vi.spyOn(globalThis, 'Function')
    const { parseReaderCounts } = await import('@/lib/reader-counts')

    expect(parseReaderCounts({ readers: { article: 3 } })).toEqual({
      article: 3,
    })
    expect(probe).not.toHaveBeenCalled()
  })
})

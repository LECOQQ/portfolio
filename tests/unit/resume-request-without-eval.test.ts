import { describe, expect, it, vi } from 'vitest'

// Its own file: zod caches its probe once per process, so each module that
// parses with zod needs a fresh one.
describe('resume request under a policy without eval', () => {
  it('never probes new Function when the form is validated', async () => {
    const probe = vi.spyOn(globalThis, 'Function')
    const { createResumeRequestSchema } =
      await import('@/features/contact/application/resume-request')

    expect(
      createResumeRequestSchema('fr-FR').safeParse({
        identity: 'Ada',
        email: 'ada@example.com',
        reason: 'Une demande de CV assez longue.',
      }).success,
    ).toBe(true)
    expect(probe).not.toHaveBeenCalled()
  })
})

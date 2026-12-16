import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

// The public export the CI replays the suite in has no `.git`: eslint.config.mjs
// refuses a test that runs git on the repository.
async function messages(code: string) {
  const [result] = await new ESLint().lintText(code, {
    filePath: 'tests/unit/example.test.ts',
  })
  return (result?.messages ?? []).map((message) => message.ruleId)
}

describe('no git on the repository in tests', () => {
  it.each([
    "execFileSync('git', ['status'], { encoding: 'utf8' })",
    "run('git', ['log'])",
    "execSync('git rev-parse HEAD')",
    "execFileSync('git', ['ls-files'], { cwd: root })",
  ])('refuses %s', async (code) => {
    expect(await messages(code)).toContain('no-restricted-syntax')
  })

  it.each([
    "execFileSync('git', args, { cwd: repository, encoding: 'utf8' })",
    "execFileSync('ssh-keygen', ['-q'])",
    "join(bin, 'git')",
  ])('lets through %s', async (code) => {
    expect(await messages(code)).not.toContain('no-restricted-syntax')
  })
})

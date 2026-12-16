import { spawnSync } from 'node:child_process'
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { afterEach, describe, expect, it } from 'vitest'

const script = path.resolve(
  __dirname,
  '../../scripts/ensure-shell-lint-tools.sh',
)
const directories: string[] = []

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

const fakeShfmt = '#!/bin/sh\necho fake shfmt\n'

/** Runs `source` with a ShellCheck already installed, no shfmt, and a curl that serves a fake binary. */
function install(source: string) {
  const root = mkdtempSync(path.join(tmpdir(), 'portfolio-shell-tools-'))
  directories.push(root)
  const home = path.join(root, 'home')
  const bin = path.join(root, 'bin')
  mkdirSync(home)
  mkdirSync(bin)
  const tool = (name: string, body: string) => {
    writeFileSync(path.join(bin, name), `#!/bin/sh\n${body}\n`)
    chmodSync(path.join(bin, name), 0o755)
  }
  writeFileSync(path.join(root, 'shfmt'), fakeShfmt)
  tool('shellcheck', 'echo fake shellcheck')
  tool('sudo', `touch "${root}/package-manager-called"`)
  tool('apt-get', `touch "${root}/package-manager-called"`)
  tool(
    'curl',
    `while [ $# -gt 0 ]; do
  [ "$1" = --output ] && out="$2"
  shift
done
cp "${root}/shfmt" "$out"`,
  )

  const scriptPath = path.join(root, 'ensure-shell-lint-tools.sh')
  writeFileSync(
    scriptPath,
    source.replaceAll(
      '{{binary-hash}}',
      createHash('sha256').update(fakeShfmt).digest('hex'),
    ),
  )
  const githubPath = path.join(root, 'github-path')
  const result = spawnSync('bash', [scriptPath], {
    encoding: 'utf8',
    env: {
      NODE_ENV: 'test',
      HOME: home,
      PATH: `${bin}:/usr/bin:/bin`,
      GITHUB_PATH: githubPath,
    },
  })
  return { result, root, home, githubPath }
}

const pinnedScript = readFileSync(script, 'utf8')

describe('ensure-shell-lint-tools.sh', () => {
  it('refuses a shfmt binary that does not match the pinned digest', () => {
    const { result, root, home, githubPath } = install(pinnedScript)

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('does not match the pinned SHA-256')
    expect(existsSync(path.join(home, '.local/bin/shfmt'))).toBe(false)
    expect(existsSync(githubPath)).toBe(false)
    expect(existsSync(path.join(root, 'package-manager-called'))).toBe(false)
  })

  it('installs a verified shfmt for the user, without the package manager', () => {
    const { result, root, home, githubPath } = install(
      pinnedScript.replace(
        /SHFMT_SHA256="[0-9a-f]{64}"/,
        'SHFMT_SHA256="{{binary-hash}}"',
      ),
    )

    expect(result.status).toBe(0)
    expect(result.stdout).toContain('fake shfmt')
    expect(existsSync(path.join(home, '.local/bin/shfmt'))).toBe(true)
    expect(readFileSync(githubPath, 'utf8')).toBe(`${home}/.local/bin\n`)
    expect(existsSync(path.join(root, 'package-manager-called'))).toBe(false)
  })
})

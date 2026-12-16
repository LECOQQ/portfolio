import { spawnSync } from 'node:child_process'
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const repository = path.resolve(__dirname, '../..')
const FONT_FILES = [
  'Inter-latin.woff2',
  'Inter-latin-ext.woff2',
  'Montserrat-latin.woff2',
  'FiraCode-latin.woff2',
  'OFL-Inter.txt',
  'OFL-Montserrat.txt',
  'OFL-FiraCode.txt',
]

const TOOLS = [
  'basename',
  'cp',
  'cut',
  'dirname',
  'install',
  'mkdir',
  'mktemp',
  'rm',
  'sha256sum',
]

const directories: string[] = []

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe('Montserrat stand-in font', () => {
  it('is declared in the stylesheet under the name the layout falls back to', () => {
    const css = readFileSync(path.join(repository, 'app/globals.css'), 'utf8')
    const layout = readFileSync(
      path.join(repository, 'ui/site-root-layout.tsx'),
      'utf8',
    )

    const declared = /@font-face\s*{[^}]*font-family:\s*([\w-]+)/.exec(css)?.[1]
    const used = /fallback:\s*\['([\w-]+)'\]/.exec(layout)?.[1]

    expect(declared).toBeTruthy()
    expect(used).toBe(declared)
  })
})

describe('scripts/fetch-fonts.sh', () => {
  /**
   * Runs a copy of the script in a scratch tree (it writes next to its own
   * location) with a curl that serves `served(name)` instead of the network.
   */
  function fetchFonts(served: (_name: string) => string) {
    const root = mkdtempSync(path.join(tmpdir(), 'portfolio-fetch-fonts-'))
    directories.push(root)
    mkdirSync(path.join(root, 'scripts'))
    mkdirSync(path.join(root, 'bin'))
    copyFileSync(
      path.join(repository, 'scripts/fetch-fonts.sh'),
      path.join(root, 'scripts/fetch-fonts.sh'),
    )
    writeFileSync(
      path.join(root, 'bin/curl'),
      `#!/bin/sh
while [ $# -gt 0 ]; do
  [ "$1" = --output ] && out="$2"
  shift
done
case "$(basename "$out")" in
${FONT_FILES.map((name) => `  ${name}) cp "${served(name)}" "$out" ;;`).join('\n')}
  *) exit 1 ;;
esac
`,
    )
    chmodSync(path.join(root, 'bin/curl'), 0o755)

    // The script sees only bin/: the fake curl and the tools it needs, so a
    // missing fake or a call to another downloader fails instead of reaching
    // the network.
    const [bash = 'bash', ...tools] = spawnSync(
      'bash',
      ['-c', 'command -v "$@"', '_', 'bash', ...TOOLS],
      { encoding: 'utf8' },
    )
      .stdout.trim()
      .split('\n')
    for (const tool of tools) {
      symlinkSync(tool, path.join(root, 'bin', path.basename(tool)))
    }

    const result = spawnSync(
      bash,
      [path.join(root, 'scripts/fetch-fonts.sh')],
      {
        encoding: 'utf8',
        env: { ...process.env, PATH: path.join(root, 'bin') },
      },
    )
    const installed = existsSync(path.join(root, 'ui/fonts'))
      ? readdirSync(path.join(root, 'ui/fonts')).sort()
      : []
    return { result, installed }
  }

  const tracked = (name: string) => path.join(repository, 'ui/fonts', name)

  it('installs every file when each one matches its pinned hash', () => {
    const { result, installed } = fetchFonts(tracked)

    expect(result.status, result.stderr).toBe(0)
    expect(installed).toEqual([...FONT_FILES].sort())
  })

  it('refuses a file that does not match its hash and installs nothing', () => {
    const corrupt = path.join(
      mkdtempSync(path.join(tmpdir(), 'portfolio-corrupt-font-')),
      'corrupt',
    )
    directories.push(path.dirname(corrupt))
    writeFileSync(corrupt, 'not the font')

    const { result, installed } = fetchFonts((name) =>
      name === 'Inter-latin.woff2' ? corrupt : tracked(name),
    )

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('Inter-latin.woff2')
    expect(installed).toEqual([])
  })
})

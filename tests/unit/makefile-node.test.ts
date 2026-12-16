import { spawnSync } from 'node:child_process'
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const root = path.resolve(__dirname, '../..')
const wanted = readFileSync(path.join(root, '.nvmrc'), 'utf8').trim()
const directories: string[] = []

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function script(file: string, body: string) {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, `#!/bin/sh\n${body}\n`)
  chmodSync(file, 0o755)
}

function fakeNode(file: string, version: string) {
  script(file, `echo v${version}`)
}

/** Runs the real Makefile, with a node on PATH and an nvm directory of the test's making. */
function run(setup: {
  pathNode: string
  installed: string[]
  nvmDir?: 'NVM_DIR' | 'HOME'
}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'portfolio-makefile-node-'))
  directories.push(dir)
  const home = path.join(dir, 'home')
  const nvm = path.join(dir, 'nvm')
  const tools = path.join(dir, 'tools')
  const pathNodeBin = path.join(dir, 'path-node')
  mkdirSync(home)
  mkdirSync(tools)
  // The tools the Makefile reads and doctor calls, so the PATH holds no real node.
  const find = (name: string) =>
    spawnSync('sh', ['-c', `command -v ${name}`], {
      encoding: 'utf8',
    }).stdout.trim()
  for (const name of ['bash', 'sh', 'cat', 'tr', 'find', 'awk']) {
    spawnSync('ln', ['-s', find(name), path.join(tools, name)])
  }
  script(path.join(tools, 'pnpm'), 'echo 0')
  script(path.join(tools, 'shellcheck'), 'echo "version: 0"')
  script(path.join(tools, 'shfmt'), 'echo 0')
  fakeNode(path.join(pathNodeBin, 'node'), setup.pathNode)
  for (const version of setup.installed) {
    fakeNode(
      path.join(
        setup.nvmDir === 'HOME' ? path.join(home, '.nvm') : nvm,
        'versions/node',
        `v${version}/bin/node`,
      ),
      version,
    )
  }
  const probe = path.join(dir, 'probe.mk')
  writeFileSync(
    probe,
    [
      'probe: ; @echo "$$PATH"; $(MAKE) --no-print-directory -f Makefile -f $(lastword $(MAKEFILE_LIST)) probe-nested',
      'probe-nested: ; @echo "$$PATH"',
    ].join('\n') + '\n',
  )
  const make = find('make')
  const initialPath = [pathNodeBin, tools].join(path.delimiter)
  // Nothing of the caller's environment (MAKEFLAGS, MAKELEVEL, PATH) reaches make.
  const env = {
    NODE_ENV: 'test' as const,
    HOME: home,
    PATH: initialPath,
    ...(setup.nvmDir === 'HOME' ? {} : { NVM_DIR: nvm }),
  }
  const doctor = spawnSync(make, ['--no-print-directory', 'doctor'], {
    cwd: root,
    env,
    encoding: 'utf8',
  })
  const probed = spawnSync(
    make,
    ['--no-print-directory', '-f', 'Makefile', '-f', probe, 'probe'],
    { cwd: root, env, encoding: 'utf8' },
  )
  const [outer, nested] = probed.stdout.trim().split('\n')
  return {
    doctor: doctor.stdout.trim(),
    outer,
    nested,
    nvmBin: path.join(
      setup.nvmDir === 'HOME' ? path.join(home, '.nvm') : nvm,
      'versions/node',
      `v${wanted}/bin`,
    ),
    initialPath,
  }
}

describe('Makefile node', () => {
  it('puts the node of .nvmrc first when the node on PATH is another one', () => {
    const result = run({ pathNode: '1.0.0', installed: [wanted] })
    expect(result.doctor).toContain(`node v${wanted},`)
    expect(result.outer).toBe(`${result.nvmBin}:${result.initialPath}`)
  })

  it('does not grow PATH in a sub-make', () => {
    const result = run({ pathNode: '1.0.0', installed: [wanted] })
    expect(result.nested).toBe(result.outer)
  })

  it('looks in ~/.nvm when NVM_DIR is not set', () => {
    const result = run({
      pathNode: '1.0.0',
      installed: [wanted],
      nvmDir: 'HOME',
    })
    expect(result.outer).toBe(`${result.nvmBin}:${result.initialPath}`)
  })

  it('leaves PATH alone when the node on PATH is already the right one', () => {
    const result = run({ pathNode: wanted, installed: [wanted] })
    expect(result.outer).toBe(result.initialPath)
    expect(result.doctor).toContain(`node v${wanted},`)
  })

  it('leaves PATH alone without nvm', () => {
    const result = run({ pathNode: '1.0.0', installed: [] })
    expect(result.outer).toBe(result.initialPath)
    expect(result.doctor).toContain('node v1.0.0,')
  })

  it('leaves PATH alone when nvm lacks the version of .nvmrc', () => {
    const result = run({ pathNode: '1.0.0', installed: ['1.0.1'] })
    expect(result.outer).toBe(result.initialPath)
    expect(result.doctor).toContain('node v1.0.0,')
  })
})

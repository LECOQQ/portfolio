import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterEach, describe, expect, it } from 'vitest'
import {
  formatMap,
  inlineScriptHashes,
  mergeBareScripts,
  parseMap,
  RESPONSE_BUDGET_BYTES,
  responseHeadBytes,
  unlistedScripts,
} from '../../scripts/csp-hashes.mjs'

const run = promisify(execFile)
const SCRIPT = path.resolve('scripts/csp-hashes.mjs')

const template = readFileSync('infra/nginx/default.conf.template', 'utf8')
const headers = readFileSync(
  'infra/nginx/security-headers.conf.template',
  'utf8',
)
const dockerfile = readFileSync('infra/Dockerfile', 'utf8')
const buildScript = readFileSync('scripts/build.sh', 'utf8')

const INCLUDE = 'include /etc/nginx/conf.d/snippets/security-headers.conf'

type Block = { name: string; directives: string[] }

/** The directives of every block of an nginx file, nested blocks apart. */
function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [{ name: '', directives: [] }]
  const open: Block[] = [blocks[0]!]
  let statement = ''
  let quote = ''
  for (const character of source.replace(/^\s*#.*$/gm, '')) {
    if (quote) {
      statement += character
      if (character === quote) quote = ''
    } else if (character === '"' || character === "'") {
      statement += character
      quote = character
    } else if (character === ';') {
      open.at(-1)!.directives.push(statement.trim())
      statement = ''
    } else if (character === '{') {
      const block = { name: statement.trim(), directives: [] }
      blocks.push(block)
      open.push(block)
      statement = ''
    } else if (character === '}') {
      open.pop()
      statement = ''
    } else {
      statement += character
    }
  }
  return blocks
}

const blocks = parseBlocks(template)

/** The value of an add_header the file sets, and whether it carries `always`. */
function postedHeader(name: string) {
  for (const line of parseBlocks(headers)[0]!.directives) {
    const match = /^add_header (\S+) "([^"]*)"( always)?$/.exec(line)
    if (match?.[1] === name) return { value: match[2], always: !!match[3] }
  }
  return undefined
}

const policy = /add_header Content-Security-Policy "([^"]*)"/.exec(headers)![1]!
const directive = (name: string) =>
  policy
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.split(' ')[0] === name)

describe('Content-Security-Policy of the site', () => {
  it('lets no inline script run on the strength of unsafe-inline or eval', () => {
    const scriptDirectives = policy
      .split(';')
      .map((part) => part.trim())
      .filter((part) => part.startsWith('script-src'))

    expect(scriptDirectives.length).toBeGreaterThan(0)
    for (const scriptDirective of scriptDirectives) {
      expect(scriptDirective).not.toContain("'unsafe-inline'")
      expect(scriptDirective).not.toContain("'unsafe-eval'")
    }
  })

  it('lists the hashes of the requested page in script-src', () => {
    expect(directive('script-src')).toContain('$csp_script_hashes')
  })

  it('refuses every frame ancestor, on every response', () => {
    const csp = postedHeader('Content-Security-Policy')

    expect(csp?.always).toBe(true)
    expect(csp?.value?.split(';').map((part) => part.trim())).toContain(
      "frame-ancestors 'none'",
    )
  })

  it('denies framing by header too, for browsers that ignore frame-ancestors', () => {
    expect(postedHeader('X-Frame-Options')).toEqual({
      value: 'DENY',
      always: true,
    })
  })

  it('keeps the cross-origin isolation headers', () => {
    expect(headers).toContain(
      'add_header Cross-Origin-Opener-Policy "same-origin" always;',
    )
    expect(headers).toContain(
      'add_header Cross-Origin-Resource-Policy "same-origin" always;',
    )
    expect(headers).toContain(
      'add_header Cross-Origin-Embedder-Policy "credentialless" always;',
    )
  })
})

describe('Security headers written once', () => {
  const securityHeaders = [...headers.matchAll(/add_header (\S+) /g)].map(
    (match) => match[1]!,
  )

  it('are all in the included file, and only there', () => {
    expect(securityHeaders).toContain('Content-Security-Policy')
    for (const name of securityHeaders) {
      expect(template).not.toContain(`add_header ${name} `)
    }
  })

  it('are included by every block that sets an add_header of its own', () => {
    const server = blocks.find((block) => block.name === 'server')!
    const named = (fragment: string) =>
      blocks.find((block) => block.name.includes(fragment))!

    for (const block of [
      server,
      named('/_next/static/'),
      named('/stats/readers.json'),
    ]) {
      expect(block.directives, block.name).toContain(INCLUDE)
    }
    for (const block of blocks) {
      if (block.directives.some((line) => line.startsWith('add_header '))) {
        expect(block.directives, block.name).toContain(INCLUDE)
      }
    }
  })

  it('reach the image through the templates the entrypoint substitutes', () => {
    const copy =
      /COPY infra\/nginx\/security-headers\.conf\.template (\S+)/.exec(
        dockerfile,
      )

    expect(copy?.[1]).toMatch(/^\/etc\/nginx\/templates\/.+\.conf\.template$/)
    const output = copy![1]!
      .replace('/etc/nginx/templates/', '/etc/nginx/conf.d/')
      .replace(/\.template$/, '')
    expect(`include ${output}`).toBe(INCLUDE)
  })

  it('substitute the one variable the image defines, and no other', () => {
    const variables = new Set(
      [...(template + headers).matchAll(/\$\{(\w+)\}/g)].map(
        (match) => match[1],
      ),
    )

    expect([...variables]).toEqual(['UMAMI_ORIGIN'])
    expect(dockerfile).toContain('ENV UMAMI_ORIGIN=')
  })
})

describe('Hash map of the inline scripts', () => {
  it('is copied to the path the template includes, and built from the export', () => {
    const included = /^include (\S+csp-hashes\.conf);$/m.exec(template)?.[1]

    expect(dockerfile).toContain(
      `COPY --from=build /app/build/csp-hashes.conf ${included}`,
    )
    expect(
      buildScript.indexOf('node scripts/csp-hashes.mjs\n'),
    ).toBeGreaterThan(buildScript.indexOf('pnpm exec next build'))
    expect(buildScript).toContain('node scripts/csp-hashes.mjs --check\n')
  })

  it('is read before any map, which it sets the hash bucket size of', () => {
    expect(
      template.indexOf('include /etc/nginx/csp-hashes.conf;'),
    ).toBeLessThan(template.indexOf('map "'))
  })
})

describe('Other server settings', () => {
  it('compresses the XML of the feed and the sitemap', () => {
    const types = blocks
      .flatMap((block) => block.directives)
      .find((line) => line.startsWith('gzip_types '))!
      .split(/\s+/)

    expect(types).toContain('text/xml')
    expect(types).toContain('application/xml')
  })

  it('never shows a returning visitor the former version of a page or a visual', () => {
    const expiries = blocks.flatMap(({ name, directives }) =>
      directives
        .filter((line) => line.startsWith('expires '))
        .map((line) => [name, line]),
    )

    // `expires -1` sends `Cache-Control: no-cache`: kept, but checked. Only a
    // name that carries a hash may be kept without asking.
    expect(expiries).toEqual([
      ['server', 'expires -1'],
      ['location /_next/static/', 'expires 1y'],
      // Sends the same header by itself.
      ['location = /stats/readers.json', 'expires off'],
    ])
  })

  it('relays the sitemap of each project site, and resolves its host per request', () => {
    const relay = blocks.find((block) => block.name.includes('/sitemaps/'))!
    const path = new RegExp(
      relay.name.replace('location ~ ', '').replace('(?<project>', '('),
    )
    const sites = readdirSync('content/projects')
      .filter((file) => file.endsWith('.en.mdx'))
      .flatMap(
        (file) =>
          /^site: 'https:\/\/lecoqq\.github\.io\/([^/]+)\/'$/m.exec(
            readFileSync(`content/projects/${file}`, 'utf8'),
          )?.[1] ?? [],
      )

    expect(sites).toEqual(['qbit-ops', 'Waitarr'])
    for (const site of sites) {
      expect(path.exec(`/sitemaps/${site}.xml`)?.[1]).toBe(site)
    }
    expect(path.test('/sitemaps/other.xml')).toBe(false)
    // A name written in proxy_pass is resolved at start: without DNS, nginx
    // would not start and the whole site would be down. A name in a variable
    // needs the resolver, without which every request fails.
    expect(relay.directives).toContain(
      'resolver 127.0.0.11 valid=300s ipv6=off',
    )
    expect(relay.directives).toContain('set $project_host lecoqq.github.io')
    expect(relay.directives).toContain(
      'proxy_pass https://$project_host/$project/sitemap.xml',
    )
    expect(relay.directives).toContain('proxy_ssl_verify on')
    expect(relay.directives).toContain('proxy_pass_request_headers off')
    // Of two policies the browser keeps the first, which is the relayed one.
    expect(relay.directives).toContain(
      'proxy_hide_header Strict-Transport-Security',
    )
  })

  it('redirects with a relative Location, whatever the proxy in front does with TLS', () => {
    const server = blocks.find((block) => block.name === 'server')!

    expect(server.directives).toContain('absolute_redirect off')
  })
})

const sha = (text: string) =>
  `'sha256-${createHash('sha256').update(text).digest('base64')}'`

describe('Inline script hashes of a page', () => {
  it('hashes each inline script, once', () => {
    const html =
      '<script>self.a=1</script><p></p><script>self.a=1</script><script async>self.b=2</script>'

    expect(inlineScriptHashes(html)).toEqual(
      [sha('self.a=1'), sha('self.b=2')].sort(),
    )
  })

  it('leaves out external scripts and JSON data blocks, which do not run inline', () => {
    const html =
      '<script src="/a.js"></script><script type="application/ld+json">{"a":1}</script><script type="application/json">{}</script><script>run()</script>'

    expect(inlineScriptHashes(html)).toEqual([sha('run()')])
  })

  it('hashes what the parser sees: line breaks become LF', () => {
    expect(inlineScriptHashes('<script>a\r\nb\rc</script>')).toEqual([
      sha('a\nb\nc'),
    ])
  })

  it('does not take a ">" inside an attribute for the end of the tag', () => {
    expect(inlineScriptHashes('<script data-x="a>b">run()</script>')).toEqual([
      sha('run()'),
    ])
  })

  it('writes a map nginx can read back, and refuses a path it cannot quote', () => {
    const pages = new Map([
      ['/about/index.html', [sha('b'), sha('a')].sort()],
      ['/index.html', [sha('c')]],
      ['/empty/index.html', []],
    ])
    const text = formatMap(pages)

    expect(text).toMatch(/^map_hash_bucket_size \d+;$/m)
    // Keyed on the file nginx serves, and closed to every page it does not list.
    expect(text).toMatch(/^map \$uri \$csp_script_hashes \{$/m)
    expect(text).toMatch(/^\s+default "";$/m)
    expect(parseMap(text)).toEqual(
      new Map([
        ['/about/index.html', [sha('b'), sha('a')].sort()],
        ['/index.html', [sha('c')]],
      ]),
    )
    expect(() => formatMap(new Map([['/a" b.html', [sha('a')]]]))).toThrow(
      'Unsafe page path',
    )
  })

  it('sizes the hash bucket for the longest path', () => {
    const long = `/${'a'.repeat(100)}/index.html`
    const bucket = (pages: Map<string, string[]>) =>
      Number(/map_hash_bucket_size (\d+);/.exec(formatMap(pages))![1])

    expect(bucket(new Map([['/index.html', [sha('a')]]]))).toBe(64)
    expect(bucket(new Map([[long, [sha('a')]]]))).toBeGreaterThanOrEqual(
      long.length + 16,
    )
  })

  it('merges a run of adjacent bare scripts into one, in order', () => {
    const html =
      '<p></p><script>a()</script>\n<script>b()</script><script>c()</script><script src="/x.js"></script><script>d()</script>'

    expect(mergeBareScripts(html)).toBe(
      '<p></p><script>a();\nb();\nc()</script><script src="/x.js"></script><script>d()</script>',
    )
    expect(mergeBareScripts(mergeBareScripts(html))).toBe(
      mergeBareScripts(html),
    )
  })

  it('does not merge scripts that carry attributes or sit apart', () => {
    const html =
      '<script id="a">a()</script><script>b()</script><p></p><script>c()</script><script async>d()</script>'

    expect(mergeBareScripts(html)).toBe(html)
  })

  it('measures the response head from the status line and every header', () => {
    const bytes = (count: number) =>
      responseHeadBytes(
        headers,
        Array.from({ length: count }, (_, index) => sha(String(index))),
      )

    // A hash and its separator are 54 bytes.
    expect(bytes(10) - bytes(9)).toBe(54)
    expect(bytes(0)).toBeGreaterThan(900)
    expect(bytes(0)).toBeLessThan(RESPONSE_BUDGET_BYTES - 1500)
  })

  it('reports an inline script its page does not list', () => {
    const pages = new Map([['/a/index.html', '<script>one()</script>']])
    const listed = formatMap(new Map([['/a/index.html', [sha('one()')]]]))

    expect(unlistedScripts(pages, listed)).toEqual([])
    expect(unlistedScripts(pages, formatMap(new Map()))).toEqual([
      `/a/index.html ${sha('one()')}`,
    ])
    // Listed on another page is not listed on this one.
    expect(
      unlistedScripts(
        pages,
        formatMap(new Map([['/b/index.html', [sha('one()')]]])),
      ),
    ).toEqual([`/a/index.html ${sha('one()')}`])
  })
})

describe('Response head of a page, header by header', () => {
  // The bytes a header adds to an empty head: `X-A: v\r\n` is 8.
  const added = (source: string) =>
    responseHeadBytes(source, []) - responseHeadBytes('', [])

  it.each([
    ['with always', 'add_header X-A "v" always;', 8],
    ['without always', 'add_header X-A "v";', 8],
    ['with a bare value', 'add_header X-A v always;', 8],
    ['with single quotes', "add_header X-A 'v' always;", 8],
    ['with a quoted name', 'add_header "X-A" "v" always;', 8],
    ['with a single-quoted name', "add_header 'X-A' v;", 8],
    ['with a quoted always', 'add_header X-A v "always";', 8],
    ['over spaces and lines', 'add_header\n  X-A\n\t"v"  \n always ;', 8],
    ['with an escaped quote in the value', 'add_header X-A "a\\"b";', 10],
    ['with a # inside the value', 'add_header X-A "a # b" always;', 12],
    [
      'after a comment line',
      '# add_header X-B "no" always;\nadd_header X-A v;',
      8,
    ],
    [
      'before a trailing comment',
      'add_header X-A v; # add_header X-B "no";',
      8,
    ],
    ['twice on a line', 'add_header X-A v; add_header X-A v always;', 16],
  ])('counts a header written %s', (_form, source, bytes) => {
    expect(added(source)).toBe(bytes)
  })

  it('does not count a commented header', () => {
    expect(added('# add_header X-A "v" always;')).toBe(0)
  })

  it.each([
    ['an argument nginx does not know', 'add_header X-A v often;'],
    ['an extra argument', 'add_header X-A v always more;'],
    ['no value', 'add_header X-A;'],
    ['no semicolon', 'add_header X-A v'],
    ['a brace in place of the semicolon', 'add_header X-A v {'],
    ['an open quote', 'add_header X-A "v always;'],
  ])('refuses a header with %s, naming its line', (_form, source) => {
    expect(() => responseHeadBytes(`# first\n${source}`, [])).toThrow(
      /line 2: add_header/,
    )
  })
})

describe('csp-hashes command', () => {
  const directories: string[] = []

  afterEach(async () => {
    await Promise.all(
      directories
        .splice(0)
        .map((directory) => rm(directory, { recursive: true, force: true })),
    )
  })

  async function exportWith(pages: Record<string, string>) {
    const directory = await mkdtemp(path.join(tmpdir(), 'csp-hashes-'))
    directories.push(directory)
    for (const [file, html] of Object.entries(pages)) {
      const target = path.join(directory, 'out', file)
      await mkdir(path.dirname(target), { recursive: true })
      await writeFile(target, html)
    }
    return directory
  }

  const execute = (directory: string, ...args: string[]) =>
    run('node', [SCRIPT, ...args], { cwd: directory })

  it('writes the map of the export and accepts what it wrote', async () => {
    const directory = await exportWith({
      'index.html': '<script>home()</script><script src="/x.js"></script>',
      'about/index.html': '<script>about()</script>',
    })

    await execute(directory)
    const map = await readFile(
      path.join(directory, 'build', 'csp-hashes.conf'),
      'utf8',
    )

    expect(parseMap(map)).toEqual(
      new Map([
        ['/about/index.html', [sha('about()')]],
        ['/index.html', [sha('home()')]],
      ]),
    )
    await expect(execute(directory, '--check')).resolves.toBeDefined()
  })

  it('refuses an export whose inline script changed after the map was written', async () => {
    const directory = await exportWith({ 'index.html': '<script>a()</script>' })
    await execute(directory)
    await writeFile(
      path.join(directory, 'out', 'index.html'),
      '<script>a()</script><script>injected()</script>',
    )

    await expect(execute(directory, '--check')).rejects.toMatchObject({
      stderr: expect.stringContaining(`/index.html ${sha('injected()')}`),
    })
  })

  it('merges the bare scripts of the export before hashing them', async () => {
    const directory = await exportWith({
      'index.html': '<script>a()</script><script>b()</script>',
    })

    await execute(directory)

    await expect(
      readFile(path.join(directory, 'out', 'index.html'), 'utf8'),
    ).resolves.toBe('<script>a();\nb()</script>')
    await expect(execute(directory, '--check')).resolves.toBeDefined()
  })

  it('refuses a page whose response headers outgrow what a proxy reads', async () => {
    const scripts = Array.from(
      { length: 50 },
      (_, index) => `<script id="s${index}">run(${index})</script>`,
    ).join('')
    const directory = await exportWith({ 'index.html': scripts })

    await expect(execute(directory)).rejects.toMatchObject({
      stderr: expect.stringContaining('/index.html lists 50 hashes'),
    })
  })

  it('refuses to run without an export', async () => {
    const directory = await exportWith({ 'robots.txt': 'x' })

    await expect(execute(directory)).rejects.toMatchObject({
      stderr: expect.stringContaining('No page'),
    })
  })
})

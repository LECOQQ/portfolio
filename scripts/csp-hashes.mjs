#!/usr/bin/env node

/**
 * Writes the Content-Security-Policy script allowlist of the static export.
 *
 * Next writes the page payload as inline scripts, different on every page,
 * and a static export has no server to give them a nonce. Each page gets the
 * sha256 of its own inline scripts instead: an nginx `map` from the served
 * file to its hashes (`build/csp-hashes.conf`), read by the policy of
 * `infra/nginx/security-headers.conf.template`. One policy listing every
 * hash of the site would exceed what a reverse proxy accepts in a response
 * header, so the build also refuses a page whose response headers outgrow the
 * budget.
 *
 * Next splits the payload into dozens of adjacent bare scripts, each one a
 * hash: they are first merged into one script per run, in the same order,
 * which is what keeps the list of a page short.
 *
 * `--check` reads the written map back and refuses any inline script of the
 * export that its page does not list.
 */

import { createHash } from 'node:crypto'
import path from 'node:path'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

const EXPORT_ROOT = 'out'
const MAP_FILE = path.join('build', 'csp-hashes.conf')
const MAP_VARIABLE = '$csp_script_hashes'
const HEADERS_TEMPLATE = fileURLToPath(
  new URL('../infra/nginx/security-headers.conf.template', import.meta.url),
)
/**
 * Bytes of the whole response head of a page (status line and every header).
 * A reverse proxy reads it into a 4 KB buffer by default and answers 502 past
 * it: the budget keeps a quarter of that as margin.
 */
export const RESPONSE_BUDGET_BYTES = 3072
/** The status line and the headers nginx adds itself (Date, Content-Length, ETag...). */
const NGINX_HEAD_BYTES = 400
/** The analytics origin of production is not known at build: a long one. */
const ANALYTICS_ORIGIN = `https://${'a'.repeat(40)}`

/** A token of an nginx file: blank or comment, quoted word, delimiter, bare word, stray quote. */
const NGINX_TOKEN =
  /\s+|#[^\n]*|"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|([;{}])|((?:\$\{\w+\}|[^\s;{}"'])+)|(["'])/g
const SCRIPT_PATTERN =
  /<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script\s*>/gi
const DATA_BLOCK_TYPE = /\btype\s*=\s*["']?application\/(?:ld\+)?json["'\s>]/i
const EXTERNAL_SCRIPT = /\bsrc\s*=/i
const MAP_ENTRY = /^\s+(\/\S*) "([^"]*)";$/
const SAFE_URI = /^\/[A-Za-z0-9/._-]*$/

/** A page with each run of adjacent bare scripts replaced by one script. */
export function mergeBareScripts(html) {
  const bare = /<script>((?:(?!<\/script)[\s\S])*)<\/script\s*>/g
  const run = new RegExp(`(?:${bare.source}\\s*){2,}`, 'g')
  return html.replace(run, (scripts) => {
    const bodies = [...scripts.matchAll(bare)].map(([, body]) => body)
    return `<script>${bodies.join(';\n')}</script>`
  })
}

/**
 * Bytes of the response head of a page listing `hashes`, from the headers of
 * the included file. Every form of `add_header name value [always];` that
 * nginx accepts counts (any spacing, any quoting); one it cannot read throws.
 */
export function responseHeadBytes(headersTemplate, hashes) {
  let bytes = NGINX_HEAD_BYTES
  let words = []
  const unreadable = (at, what) => {
    const lines = headersTemplate.slice(0, at).split('\n')
    const text = headersTemplate.split('\n')[lines.length - 1].trim()
    throw new Error(
      `Unreadable ${what} in the response headers, line ${lines.length}: ${text}`,
    )
  }
  for (const match of headersTemplate.matchAll(NGINX_TOKEN)) {
    const [, double, single, stop, word, stray] = match
    if (stray) unreadable(match.index, 'quote')
    const text = double ?? single ?? word
    if (text !== undefined) {
      words.push({ at: match.index, text: text.replace(/\\(.)/g, '$1') })
    }
    if (!stop) continue
    if (words[0]?.text === 'add_header') {
      const [, name, value, always] = words
      if (
        stop !== ';' ||
        words.length < 3 ||
        words.length > 4 ||
        (always && always.text !== 'always')
      ) {
        unreadable(words[0].at, 'add_header')
      }
      const expanded = value.text
        .replaceAll('${UMAMI_ORIGIN}', ANALYTICS_ORIGIN)
        .replace(MAP_VARIABLE, () => hashes.join(' '))
      bytes += `${name.text}: ${expanded}\r\n`.length
    }
    words = []
  }
  if (words.length > 0) unreadable(words[0].at, 'statement')
  return bytes
}

/**
 * The sha256 source expressions of the inline scripts of a page. A JSON data
 * block is not executed, so the policy does not apply to it.
 */
export function inlineScriptHashes(html) {
  const hashes = new Set()
  for (const [, attributes, body] of html.matchAll(SCRIPT_PATTERN)) {
    if (EXTERNAL_SCRIPT.test(attributes) || DATA_BLOCK_TYPE.test(attributes)) {
      continue
    }
    // The HTML parser turns CR LF and CR into LF before a script is hashed.
    const text = body.replace(/\r\n?/g, '\n')
    hashes.add(`'sha256-${createHash('sha256').update(text).digest('base64')}'`)
  }
  return [...hashes].sort()
}

export function formatMap(pages) {
  const listed = [...pages]
    .filter(([, hashes]) => hashes.length > 0)
    .sort(([a], [b]) => (a < b ? -1 : 1))
  for (const [uri] of listed) {
    if (!SAFE_URI.test(uri)) throw new Error(`Unsafe page path: ${uri}`)
  }
  // nginx holds a key, a pointer and a length in one bucket, and refuses to
  // start when a path does not fit.
  const longest = Math.max(...listed.map(([uri]) => uri.length))
  const bucketBytes = Math.max(64, 2 ** Math.ceil(Math.log2(longest + 24)))
  const entries = listed.map(
    ([uri, hashes]) => `    ${uri} "${hashes.join(' ')}";`,
  )
  return [
    '# Generated by scripts/csp-hashes.mjs: the inline scripts of each page.',
    `map_hash_bucket_size ${bucketBytes};`,
    `map $uri ${MAP_VARIABLE} {`,
    '    default "";',
    ...entries,
    '}',
    '',
  ].join('\n')
}

export function parseMap(text) {
  const pages = new Map()
  for (const line of text.split('\n')) {
    const entry = MAP_ENTRY.exec(line)
    if (entry) pages.set(entry[1], entry[2].split(' ').filter(Boolean))
  }
  return pages
}

/** Pages of `exportRoot` as `uri -> html`, with the path nginx reaches after its index redirect. */
async function readPages(exportRoot) {
  const pages = new Map()
  const walk = async (directory) => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const entryPath = path.join(directory, entry.name)
      if (entry.isDirectory()) await walk(entryPath)
      else if (entry.name.endsWith('.html')) {
        const uri = `/${path.relative(exportRoot, entryPath).split(path.sep).join('/')}`
        pages.set(uri, await readFile(entryPath, 'utf8'))
      }
    }
  }
  await walk(exportRoot)
  return pages
}

/** The inline scripts a written map does not allow on their page. */
export function unlistedScripts(pages, mapText) {
  const listed = parseMap(mapText)
  return [...pages].flatMap(([uri, html]) =>
    inlineScriptHashes(html)
      .filter((hash) => !listed.get(uri)?.includes(hash))
      .map((hash) => `${uri} ${hash}`),
  )
}

async function main() {
  const pages = await readPages(EXPORT_ROOT)
  if (pages.size === 0) {
    throw new Error(`No page in ${EXPORT_ROOT}/: run the build first.`)
  }

  if (process.argv.includes('--check')) {
    const missing = unlistedScripts(pages, await readFile(MAP_FILE, 'utf8'))
    if (missing.length > 0) {
      throw new Error(
        `Inline scripts without a hash in ${MAP_FILE}:\n${missing.join('\n')}`,
      )
    }
    process.stdout.write(
      `CSP hashes: every inline script of ${pages.size} pages listed.\n`,
    )
    return
  }

  for (const [uri, html] of pages) {
    const merged = mergeBareScripts(html)
    if (merged !== html) {
      await writeFile(path.join(EXPORT_ROOT, uri), merged)
      pages.set(uri, merged)
    }
  }

  const headersTemplate = await readFile(HEADERS_TEMPLATE, 'utf8')
  const hashesByPage = new Map(
    [...pages].map(([uri, html]) => [uri, inlineScriptHashes(html)]),
  )
  const distinct = new Set([...hashesByPage.values()].flat())
  const [largestUri, largest] = [...hashesByPage].reduce((a, b) =>
    responseHeadBytes(headersTemplate, b[1]) >
    responseHeadBytes(headersTemplate, a[1])
      ? b
      : a,
  )
  const largestBytes = responseHeadBytes(headersTemplate, largest)

  if (largestBytes > RESPONSE_BUDGET_BYTES) {
    throw new Error(
      `${largestUri} lists ${largest.length} hashes: its response headers reach ${largestBytes} bytes, over the ${RESPONSE_BUDGET_BYTES} a reverse proxy reads by default.`,
    )
  }

  await mkdir(path.dirname(MAP_FILE), { recursive: true })
  await writeFile(MAP_FILE, formatMap(hashesByPage))
  process.stdout.write(
    `CSP hashes: ${pages.size} pages, ${distinct.size} distinct hashes, largest page ${largestUri} (${largest.length} hashes, response headers ${largestBytes} bytes of ${RESPONSE_BUDGET_BYTES}).\n`,
  )
}

if (
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    process.stderr.write(`CSP hashes failed: ${error.message}\n`)
    process.exitCode = 1
  })
}

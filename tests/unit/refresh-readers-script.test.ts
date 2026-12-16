import { execFile, execFileSync } from 'node:child_process'
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SLUG_PATTERN } from '@/lib/content-frontmatter'

const run = promisify(execFile)

const SCRIPT = 'infra/stats/refresh-readers.sh'
const WEBSITE_ID = '0b8d6c3a-4f2e-4c1d-9a7e-1234567890ab'
const USERNAME = 'readers-bot'
const PASSWORD = 'correct-horse-battery-staple'
const TOKEN = 'token-from-the-fake-umami'
const API_KEY = 'umami_key-of-the-fake-umami'

type Row = { name: string; visitors: number }

type FakeUmami = {
  rows: Row[]
  metricsStatus: number
  loginStatus: number
  // Largest page the server returns, whatever limit the client asks for.
  pageCap: number
  // Answers every page with the same row and never runs out of rows.
  endless: boolean
  requests: { method: string; url: string; authorization?: string }[]
}

let server: Server
let baseUrl: string
let umami: FakeUmami
let directory: string

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let body = ''
    request.on('data', (chunk: Buffer) => (body += chunk.toString()))
    request.on('end', () => resolve(body))
  })
}

async function handle(request: IncomingMessage, response: ServerResponse) {
  const url = new URL(request.url ?? '/', 'http://fake.invalid')
  const authorization = request.headers.authorization
  umami.requests.push({
    method: request.method ?? '',
    url: request.url ?? '',
    ...(authorization ? { authorization } : {}),
  })
  response.setHeader('Content-Type', 'application/json')

  if (url.pathname === '/api/auth/login' && request.method === 'POST') {
    const credentials = JSON.parse(await readBody(request)) as {
      username?: string
      password?: string
    }
    const valid =
      credentials.username === USERNAME && credentials.password === PASSWORD
    if (umami.loginStatus !== 200 || !valid) {
      response.statusCode = umami.loginStatus === 200 ? 401 : umami.loginStatus
      response.end('{"error":"nope"}')
      return
    }
    response.end(JSON.stringify({ token: TOKEN, user: { username: USERNAME } }))
    return
  }

  if (
    url.pathname === `/api/websites/${WEBSITE_ID}/metrics/expanded` &&
    (authorization === `Bearer ${TOKEN}` ||
      authorization === `Bearer ${API_KEY}`)
  ) {
    if (umami.metricsStatus !== 200) {
      response.statusCode = umami.metricsStatus
      response.end('{"error":"broken"}')
      return
    }
    const limit = Number(url.searchParams.get('limit'))
    const offset = Number(url.searchParams.get('offset'))
    const size = Math.min(limit, umami.pageCap)
    const rows = umami.endless
      ? Array.from({ length: size }, () => ({ name: '/endless', visitors: 1 }))
      : umami.rows.slice(offset, offset + size)
    const page = rows.map((row) => ({ ...row, pageviews: row.visitors * 2 }))
    response.end(JSON.stringify(page))
    return
  }

  response.statusCode = 404
  response.end('{}')
}

async function runScript(
  env: Record<string, string>,
): Promise<{ code: number; stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await run('bash', [SCRIPT], {
      env: { NODE_ENV: 'test', PATH: process.env['PATH'] ?? '', ...env },
    })
    return { code: 0, stdout, stderr }
  } catch (error) {
    const failure = error as {
      code: number
      stdout: string
      stderr: string
    }
    return {
      code: failure.code,
      stdout: failure.stdout,
      stderr: failure.stderr,
    }
  }
}

function refresh(
  output = join(directory, 'readers.json'),
  extraEnv: Record<string, string> = {},
) {
  return runScript({
    UMAMI_URL: `${baseUrl}/`,
    UMAMI_WEBSITE_ID: WEBSITE_ID,
    UMAMI_USERNAME: USERNAME,
    UMAMI_PASSWORD: PASSWORD,
    READERS_OUTPUT: output,
    ...extraEnv,
  })
}

function refreshWithKey(key = API_KEY) {
  return runScript({
    UMAMI_URL: baseUrl,
    UMAMI_WEBSITE_ID: WEBSITE_ID,
    UMAMI_API_KEY: key,
    READERS_OUTPUT: join(directory, 'readers.json'),
  })
}

// Puts a curl in front of the real one that journals its arguments, to prove
// a secret never travels in an argument list (visible to every local user).
async function refreshLoggingCurlArguments(
  credentials: Record<string, string>,
) {
  const bin = join(directory, 'bin')
  const log = join(directory, 'curl-arguments.log')
  mkdirSync(bin)
  writeFileSync(
    join(bin, 'curl'),
    '#!/usr/bin/env bash\nprintf "%s\\n" "$@" >> "$CURL_LOG"\nexec "$REAL_CURL" "$@"\n',
  )
  chmodSync(join(bin, 'curl'), 0o755)
  const result = await runScript({
    UMAMI_URL: baseUrl,
    UMAMI_WEBSITE_ID: WEBSITE_ID,
    READERS_OUTPUT: join(directory, 'readers.json'),
    PATH: `${bin}:${process.env['PATH'] ?? ''}`,
    CURL_LOG: log,
    REAL_CURL: execFileSync('bash', ['-c', 'command -v curl'], {
      encoding: 'utf8',
    }).trim(),
    ...credentials,
  })
  return { result, journal: readFileSync(log, 'utf8') }
}

beforeEach(async () => {
  umami = {
    rows: [],
    metricsStatus: 200,
    loginStatus: 200,
    pageCap: Number.POSITIVE_INFINITY,
    endless: false,
    requests: [],
  }
  directory = mkdtempSync(join(tmpdir(), 'readers-'))
  server = createServer((request, response) => {
    void handle(request, response)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve))
  rmSync(directory, { recursive: true, force: true })
})

describe('infra/stats/refresh-readers.sh', () => {
  it('adds both languages of an article, normalises paths and keeps the totals from 10', async () => {
    umami.rows = [
      { name: '/blog/alpha', visitors: 6 },
      { name: '/en/blog/alpha/', visitors: 7 },
      { name: '/blog/alpha/?utm_source=feed', visitors: 1 },
      { name: '/blog/beta/', visitors: 10 },
      { name: '/en/blog/gamma#intro', visitors: 4 },
      { name: '/blog/gamma', visitors: 5 },
      { name: '/blog', visitors: 500 },
      { name: '/en/blog/', visitors: 500 },
      { name: '/blog/rss.xml', visitors: 500 },
      { name: '/blog/page/2', visitors: 500 },
      { name: '/projects/alpha', visitors: 500 },
    ]

    const result = await refresh()

    expect(result.code).toBe(0)
    const published = JSON.parse(
      readFileSync(join(directory, 'readers.json'), 'utf8'),
    ) as { updatedAt: string; readers: Record<string, number> }
    expect(published.readers).toEqual({ alpha: 14, beta: 10 })
    expect(published.updatedAt).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/)
    // nginx runs as another user inside its container.
    expect(statSync(join(directory, 'readers.json')).mode & 0o777).toBe(0o644)
    expect(readdirSync(directory)).toEqual(['readers.json'])
    expect(
      umami.requests.find((request) => request.url.includes('/metrics'))
        ?.authorization,
    ).toBe(`Bearer ${TOKEN}`)
  })

  it('keeps exactly the slugs the content collections accept', async () => {
    const candidates = [
      'one',
      'a-b-2',
      '2026-recap',
      'Upper',
      'a_b',
      '-a',
      'a-',
      'a--b',
      'a.b',
    ]
    umami.rows = candidates.map((slug) => ({
      name: `/blog/${slug}`,
      visitors: 10,
    }))

    const result = await refresh()

    expect(result.code).toBe(0)
    const published = JSON.parse(
      readFileSync(join(directory, 'readers.json'), 'utf8'),
    ) as { readers: Record<string, number> }
    expect(Object.keys(published.readers).sort()).toEqual(
      candidates.filter((slug) => SLUG_PATTERN.test(slug)).sort(),
    )
  })

  it('reads every page of the metrics', async () => {
    const filler = Array.from({ length: 520 }, (_, index) => ({
      name: `/page-${index}`,
      visitors: 1,
    }))
    umami.rows = [...filler, { name: '/blog/late', visitors: 12 }]

    const result = await refresh()

    expect(result.code).toBe(0)
    const published = JSON.parse(
      readFileSync(join(directory, 'readers.json'), 'utf8'),
    ) as { readers: Record<string, number> }
    expect(published.readers).toEqual({ late: 12 })
  })

  it('writes an empty set of readers when no article reaches the threshold', async () => {
    umami.rows = [{ name: '/blog/alpha', visitors: 9 }]

    const result = await refresh()

    expect(result.code).toBe(0)
    const published = JSON.parse(
      readFileSync(join(directory, 'readers.json'), 'utf8'),
    ) as { readers: Record<string, number> }
    expect(published.readers).toEqual({})
  })

  it('keeps the previous file and fails when Umami breaks', async () => {
    const output = join(directory, 'readers.json')
    const previous = '{"updatedAt":"2026-01-01T00:00:00Z","readers":{"a":11}}\n'
    writeFileSync(output, previous)
    umami.metricsStatus = 500

    const result = await refresh(output)

    expect(result.code).not.toBe(0)
    expect(readFileSync(output, 'utf8')).toBe(previous)
    expect(readdirSync(directory)).toEqual(['readers.json'])
  })

  it('keeps the previous file and fails when the login is refused', async () => {
    const output = join(directory, 'readers.json')
    const previous = '{"updatedAt":"2026-01-01T00:00:00Z","readers":{"a":11}}\n'
    writeFileSync(output, previous)
    umami.loginStatus = 401

    const result = await refresh(output)

    expect(result.code).not.toBe(0)
    expect(readFileSync(output, 'utf8')).toBe(previous)
    expect(
      umami.requests.some((request) => request.url.includes('/metrics')),
    ).toBe(false)
  })

  it('never writes a file when Umami answers with something else than a list', async () => {
    umami.rows = []
    server.removeAllListeners('request')
    server.on('request', (request, response) => {
      if (request.url?.startsWith('/api/auth/login')) {
        response.end(JSON.stringify({ token: TOKEN }))
      } else {
        response.end('{"error":"unexpected"}')
      }
    })

    const result = await refresh()

    expect(result.code).not.toBe(0)
    expect(readdirSync(directory)).toEqual([])
  })

  it('never prints the password or the token', async () => {
    umami.rows = [{ name: '/blog/alpha', visitors: 12 }]
    const success = await refresh()
    umami.metricsStatus = 500
    const failure = await refresh()
    umami.loginStatus = 401
    const refused = await refresh()

    for (const result of [success, failure, refused]) {
      const output = `${result.stdout}${result.stderr}`
      expect(output).not.toContain(PASSWORD)
      expect(output).not.toContain(TOKEN)
    }
  })

  it('never passes the password or the token as an argument', async () => {
    umami.rows = [{ name: '/blog/alpha', visitors: 12 }]

    const { result, journal } = await refreshLoggingCurlArguments({
      UMAMI_USERNAME: USERNAME,
      UMAMI_PASSWORD: PASSWORD,
    })

    expect(result.code).toBe(0)
    // The shim saw both calls, so an empty journal cannot pass for a clean one.
    expect(journal).toContain('/api/auth/login')
    expect(journal).toContain('/metrics/expanded')
    expect(journal).not.toContain(PASSWORD)
    expect(journal).not.toContain(TOKEN)
  })

  describe('with an API key', () => {
    it('skips the login and sends the key as the bearer token', async () => {
      umami.rows = [{ name: '/blog/alpha', visitors: 12 }]

      const result = await refreshWithKey()

      expect(result.code).toBe(0)
      expect(
        umami.requests.some((request) => request.url.includes('/auth/login')),
      ).toBe(false)
      expect(
        umami.requests.find((request) => request.url.includes('/metrics'))
          ?.authorization,
      ).toBe(`Bearer ${API_KEY}`)
      const published = JSON.parse(
        readFileSync(join(directory, 'readers.json'), 'utf8'),
      ) as { readers: Record<string, number> }
      expect(published.readers).toEqual({ alpha: 12 })
    })

    it('never prints the key or passes it as an argument', async () => {
      umami.rows = [{ name: '/blog/alpha', visitors: 12 }]
      const { result, journal } = await refreshLoggingCurlArguments({
        UMAMI_API_KEY: API_KEY,
      })
      umami.metricsStatus = 500
      const failure = await refreshWithKey()

      expect(result.code).toBe(0)
      expect(journal).toContain('/metrics/expanded')
      expect(journal).not.toContain(API_KEY)
      for (const run of [result, failure]) {
        expect(`${run.stdout}${run.stderr}`).not.toContain(API_KEY)
      }
    })

    it('keeps the previous file and fails when the key is refused', async () => {
      const output = join(directory, 'readers.json')
      const previous =
        '{"updatedAt":"2026-01-01T00:00:00Z","readers":{"a":11}}\n'
      writeFileSync(output, previous)

      const result = await refreshWithKey('umami_wrong-key')

      expect(result.code).not.toBe(0)
      expect(readFileSync(output, 'utf8')).toBe(previous)
    })
  })

  it('refuses to start without a key or a login', async () => {
    const result = await runScript({
      UMAMI_URL: baseUrl,
      UMAMI_WEBSITE_ID: WEBSITE_ID,
      READERS_OUTPUT: join(directory, 'readers.json'),
    })

    expect(result.code).toBe(1)
    expect(result.stderr).toContain('UMAMI_API_KEY')
    expect(umami.requests).toEqual([])
  })

  it('keeps going past a server that caps its pages below the requested size', async () => {
    umami.pageCap = 100
    umami.rows = [
      ...Array.from({ length: 250 }, (_, index) => ({
        name: `/page-${index}`,
        visitors: 1,
      })),
      { name: '/blog/late', visitors: 12 },
    ]

    const result = await refresh()

    expect(result.code).toBe(0)
    const published = JSON.parse(
      readFileSync(join(directory, 'readers.json'), 'utf8'),
    ) as { readers: Record<string, number> }
    expect(published.readers).toEqual({ late: 12 })
  })

  it('keeps the previous file and fails when Umami never runs out of pages', async () => {
    const output = join(directory, 'readers.json')
    const previous = '{"updatedAt":"2026-01-01T00:00:00Z","readers":{"a":11}}\n'
    writeFileSync(output, previous)
    umami.endless = true

    // A few pages stand in for the 200 of production, which cost seconds.
    const result = await refresh(output, { READERS_MAX_PAGES: '3' })

    expect(result.code).not.toBe(0)
    expect(result.stderr).toContain('more pages than expected')
    expect(readFileSync(output, 'utf8')).toBe(previous)
    expect(
      umami.requests.filter((request) => request.url.includes('/metrics')),
    ).toHaveLength(3)
  })

  it('publishes only the 200 most read articles', async () => {
    umami.rows = Array.from({ length: 205 }, (_, index) => ({
      name: `/blog/article-${index}`,
      visitors: 100 + index,
    }))

    const result = await refresh()

    expect(result.code).toBe(0)
    const { readers } = JSON.parse(
      readFileSync(join(directory, 'readers.json'), 'utf8'),
    ) as { readers: Record<string, number> }
    expect(Object.keys(readers)).toHaveLength(200)
    expect(readers['article-204']).toBe(304)
    expect(readers['article-5']).toBe(105)
    expect(readers['article-4']).toBeUndefined()
  })

  it('keeps only whole positive visitor counts', async () => {
    umami.rows = [
      { name: '/blog/fraction', visitors: 15.5 },
      { name: '/blog/negative', visitors: -20 },
      { name: '/blog/mixed', visitors: 8 },
      { name: '/en/blog/mixed', visitors: 4.5 },
      { name: '/blog/whole', visitors: 11 },
    ]

    const result = await refresh()

    expect(result.code).toBe(0)
    const { readers } = JSON.parse(
      readFileSync(join(directory, 'readers.json'), 'utf8'),
    ) as { readers: Record<string, number> }
    expect(readers).toEqual({ whole: 11 })
  })

  it.each(['0', '-1', 'abc', '1.5', '010'])(
    'refuses READERS_MAX_PAGES=%s before any request or file',
    async (value) => {
      const result = await refresh(join(directory, 'readers.json'), {
        READERS_MAX_PAGES: value,
      })

      expect(result.code).toBe(1)
      expect(result.stderr).toContain('READERS_MAX_PAGES')
      expect(umami.requests).toEqual([])
      expect(readdirSync(directory)).toEqual([])
    },
  )

  it('refuses to start without its configuration', async () => {
    const result = await runScript({})

    expect(result.code).toBe(1)
    expect(result.stderr).toContain('UMAMI_URL is not set')
  })
})

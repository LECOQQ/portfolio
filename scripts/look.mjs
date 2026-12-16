#!/usr/bin/env node
// Prints portfolio pages the way an agent reads them: the accessibility tree
// (roles, names, structure) instead of a screenshot, plus the HTTP status and
// any browser error.
//
// Usage: node scripts/look.mjs [--mobile] [--click <name>]... [path]...
//   path       page to read, `/` by default; several paths read in turn
//   --mobile   use a phone viewport instead of a desktop one
//   --click    click the button or link with this accessible name before
//              reading, e.g. --click "Demander le CV complet"; repeatable
//
// The site is read from LOOK_BASE_URL, or http://127.0.0.1:$E2E_PORT (3012 by
// default). Without a server there, the script starts `next dev` for the run
// and stops it afterwards: keep `make dev DEV_PORT=3012` running to read
// several pages quickly.
import { spawn } from 'node:child_process'
import { chromium, devices } from '@playwright/test'

const READY_TIMEOUT_MS = 120_000

function parseArguments(argv) {
  const options = { mobile: false, clicks: [], paths: [] }
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (argument === '--mobile') options.mobile = true
    else if (argument === '--click') {
      const name = argv[index + 1]
      if (!name) fail('--click needs the accessible name of a button or link.')
      options.clicks.push(name)
      index += 1
    } else if (argument.startsWith('--')) fail(`Unknown option ${argument}.`)
    else options.paths.push(argument)
  }
  if (options.paths.length === 0) options.paths.push('/')
  return options
}

function fail(message) {
  process.stderr.write(`look: ${message}\n`)
  process.exit(2)
}

async function isUp(baseUrl) {
  try {
    const response = await fetch(baseUrl, { signal: AbortSignal.timeout(5000) })
    return response.status < 500
  } catch {
    return false
  }
}

async function startDevServer(port, baseUrl) {
  process.stderr.write(`look: no server at ${baseUrl}, starting next dev\n`)
  const server = spawn(
    'pnpm',
    ['run', 'dev', '-H', '127.0.0.1', '-p', String(port)],
    { detached: true, stdio: 'ignore' },
  )
  const deadline = Date.now() + READY_TIMEOUT_MS
  while (Date.now() < deadline) {
    if (await isUp(baseUrl)) return server
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  process.kill(-server.pid)
  fail(
    `next dev did not answer on ${baseUrl} within ${READY_TIMEOUT_MS / 1000}s.`,
  )
}

async function clickByName(page, name) {
  const target = page
    .getByRole('button', { name, exact: true })
    .or(page.getByRole('link', { name, exact: true }))
    .first()
  await target.click({ timeout: 10_000 })
  // Let dialogs and menus finish their entrance before reading the tree.
  await page.waitForTimeout(400)
}

async function look(context, baseUrl, path, clicks) {
  const page = await context.newPage()
  const errors = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))

  const response = await page.goto(new URL(path, baseUrl).toString(), {
    waitUntil: 'networkidle',
    timeout: READY_TIMEOUT_MS,
  })
  for (const name of clicks) await clickByName(page, name)

  const snapshot = await page.locator('body').ariaSnapshot()
  process.stdout.write(
    [
      `# ${path} -> ${response?.status() ?? 'no response'} "${await page.title()}"`,
      snapshot,
      `browser errors: ${errors.length === 0 ? 'none' : ''}`,
      ...errors.map((error) => `  - ${error}`),
      '',
    ].join('\n'),
  )
  await page.close()
}

const options = parseArguments(process.argv.slice(2))
const port = Number(process.env.E2E_PORT ?? 3012)
const baseUrl = process.env.LOOK_BASE_URL ?? `http://127.0.0.1:${port}`
const server = (await isUp(baseUrl))
  ? null
  : await startDevServer(port, baseUrl)

const browser = await chromium.launch()
try {
  const context = await browser.newContext(
    options.mobile ? devices['Pixel 7'] : devices['Desktop Chrome'],
  )
  for (const path of options.paths) {
    await look(context, baseUrl, path, options.clicks)
  }
} finally {
  await browser.close()
  if (server) process.kill(-server.pid)
}

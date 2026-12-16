#!/usr/bin/env node

/**
 * Walks the static export and resolves every internal link against the files
 * that were actually written. A dead internal link builds, deploys and 404s
 * silently - nothing else in the pipeline reports it.
 *
 * It also holds the byte budget of the images the pages serve: an image
 * under /images/ that is not one of the generated variants escapes the
 * budget the variants are held to, so it fails the build above that budget.
 */

import path from 'node:path'
import { readdir, readFile, stat } from 'node:fs/promises'
import { responsiveImageConfig } from '../config/responsive-images.mjs'

const OUTPUT_ROOT = path.resolve(process.cwd(), 'out')

/** The one path the export may link to without holding it: the proxy serves it. */
const TRACKING_SCRIPT = process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL

/** Attributes that hold site paths: a single URL, or a srcset candidate list. */
const ATTRIBUTE_PATTERN = /\b(href|src|poster|srcset|imagesrcset)="([^"]*)"/gi
const SRCSET_ATTRIBUTES = new Set(['srcset', 'imagesrcset'])
/** A preload hint of a page payload: `:HL["/images/…","image"]`. */
const PRELOAD_HINT_PATTERN = /:HL\["(\/images\/[^"]*)","image"/g
const SERVED_IMAGE_PREFIX = '/images/'
const VARIANT_PREFIX = '/images/generated/'

/** The site-absolute paths a page links to, query and fragment removed. */
function* sitePathsOf(html) {
  for (const [, attribute, value] of html.matchAll(ATTRIBUTE_PATTERN)) {
    const urls = SRCSET_ATTRIBUTES.has(attribute.toLowerCase())
      ? value.split(',').map((candidate) => candidate.trim().split(/\s+/)[0])
      : [value]

    for (const url of urls) {
      if (url?.startsWith('/') && !url.startsWith('//')) {
        yield url.split(/[#?]/)[0]
      }
    }
  }
}

async function findFiles(directory, extension) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await findFiles(entryPath, extension)))
      continue
    }
    if (entry.name.endsWith(extension)) files.push(entryPath)
  }

  return files
}

async function isFile(candidate) {
  try {
    return (await stat(candidate)).isFile()
  } catch {
    return false
  }
}

/**
 * A site path resolves like Nginx `try_files $uri $uri.html $uri/`: the file
 * itself, the same path with `.html`, or the index.html of a directory. A
 * directory without an index.html serves nothing.
 */
async function resolves(sitePath) {
  const relative = decodeURIComponent(sitePath).replace(/^\/+/, '')
  const target = path.join(OUTPUT_ROOT, relative)

  if (relative === '') return true

  for (const candidate of [
    target,
    `${target}.html`,
    path.join(target, 'index.html'),
  ]) {
    if (await isFile(candidate)) return true
  }

  return false
}

async function main() {
  const files = await findFiles(OUTPUT_ROOT, '.html')

  if (files.length === 0) {
    throw new Error(`No exported page found in ${OUTPUT_ROOT}.`)
  }

  const broken = new Map()
  const checked = new Map()

  for (const file of files) {
    const html = await readFile(file, 'utf8')
    const page = path.relative(OUTPUT_ROOT, file)

    for (const sitePath of sitePathsOf(html)) {
      if (!checked.has(sitePath)) {
        checked.set(
          sitePath,
          sitePath === TRACKING_SCRIPT || (await resolves(sitePath)),
        )
      }
      if (!checked.get(sitePath)) {
        broken.set(sitePath, [...(broken.get(sitePath) ?? []), page])
      }
    }
  }

  if (broken.size > 0) {
    for (const [sitePath, pages] of broken) {
      const sample = pages.slice(0, 3).join(', ')
      const extra = pages.length > 3 ? ` (+${pages.length - 3})` : ''
      process.stderr.write(`  ${sitePath} - linked from ${sample}${extra}\n`)
    }
    throw new Error(`${broken.size} internal link(s) point at nothing.`)
  }

  // The router prefetches the page payloads (.txt): an image preload hint in
  // one makes every page that links to it download that image.
  const served = new Set(checked.keys())
  for (const file of await findFiles(OUTPUT_ROOT, '.txt')) {
    const payload = await readFile(file, 'utf8')
    for (const [, hinted] of payload.matchAll(PRELOAD_HINT_PATTERN)) {
      served.add(hinted)
    }
  }

  const oversized = []
  for (const sitePath of served) {
    if (
      !sitePath.startsWith(SERVED_IMAGE_PREFIX) ||
      sitePath.startsWith(VARIANT_PREFIX)
    ) {
      continue
    }
    const { size } = await stat(
      path.join(OUTPUT_ROOT, decodeURIComponent(sitePath)),
    )
    if (size > responsiveImageConfig.maxVariantBytes) {
      oversized.push(`  ${sitePath} - ${size} bytes`)
    }
  }

  if (oversized.length > 0) {
    process.stderr.write(`${oversized.join('\n')}\n`)
    throw new Error(
      `${oversized.length} image(s) served outside the responsive variants exceed the ${responsiveImageConfig.maxVariantBytes}-byte budget. Serve them through their variants (next/image or getImageProps).`,
    )
  }

  process.stdout.write(
    `Internal links: ${checked.size} distinct targets resolved across ${files.length} pages.\n`,
  )
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error)
  process.stderr.write(`Internal link check failed: ${message}\n`)
  process.exitCode = 1
})

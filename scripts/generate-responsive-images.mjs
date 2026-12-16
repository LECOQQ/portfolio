#!/usr/bin/env node

import path from 'node:path'
import os from 'node:os'
import { mkdir, readdir, rm, rmdir, stat, unlink } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import {
  responsiveImageConfig,
  responsiveImageWidths,
} from '../config/responsive-images.mjs'

const RASTER_EXTENSIONS = new Set(['.avif', '.jpeg', '.jpg', '.png', '.webp'])

async function findRasterImages(directory, excludedDirectory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const images = []

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name)

    if (entry.isDirectory()) {
      if (path.resolve(entryPath) !== path.resolve(excludedDirectory)) {
        images.push(...(await findRasterImages(entryPath, excludedDirectory)))
      }
      continue
    }

    if (RASTER_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      images.push(entryPath)
    }
  }

  return images.sort()
}

/** Every file currently under `directory`, or `[]` if it does not exist yet. */
async function findExistingFiles(directory) {
  let entries
  try {
    entries = await readdir(directory, { withFileTypes: true })
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }

  const files = []

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await findExistingFiles(entryPath)))
      continue
    }
    files.push(entryPath)
  }

  return files
}

/**
 * Removes the directories left empty under `root` after a prune, deepest
 * first. `root` itself is kept: it is the loader's output contract.
 */
async function removeEmptyDirectories(root) {
  let entries
  try {
    entries = await readdir(root, { withFileTypes: true })
  } catch (error) {
    if (error.code === 'ENOENT') return
    throw error
  }

  for (const entry of entries.filter((candidate) => candidate.isDirectory())) {
    const directory = path.join(root, entry.name)
    await removeEmptyDirectories(directory)
    try {
      await rmdir(directory)
    } catch (error) {
      // ENOTEMPTY simply means the directory still holds live variants.
      if (error.code !== 'ENOTEMPTY' && error.code !== 'ENOENT') throw error
    }
  }
}

function getVariantPath(sourcePath, sourceRoot, outputRoot, width) {
  const relativeSourcePath = path.relative(sourceRoot, sourcePath)
  const parsedPath = path.parse(relativeSourcePath)

  return path.join(
    outputRoot,
    parsedPath.dir,
    `${parsedPath.name}-w${width}.webp`,
  )
}

function validateOptions({ widths, quality, maxVariantBytes }) {
  if (
    widths.length === 0 ||
    widths.some((width) => !Number.isInteger(width) || width <= 0)
  ) {
    throw new Error('Responsive image widths must be positive integers.')
  }

  if (!Number.isInteger(quality) || quality < 1 || quality > 100) {
    throw new Error(
      'Responsive image quality must be an integer from 1 to 100.',
    )
  }

  if (!Number.isInteger(maxVariantBytes) || maxVariantBytes <= 0) {
    throw new Error('Responsive image byte budget must be a positive integer.')
  }
}

/** Runs `task` over `items` with at most `limit` in flight at any time. */
async function mapWithConcurrency(items, limit, task) {
  let cursor = 0

  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (cursor < items.length) {
        const item = items[cursor]
        cursor += 1
        await task(item)
      }
    },
  )

  await Promise.all(workers)
}

export async function generateResponsiveImages({
  sourceRoot,
  outputRoot,
  widths,
  quality,
  maxVariantBytes,
  /**
   * Epoch milliseconds of the last render-option change (the config file's
   * mtime in practice). A variant older than this is stale even when its
   * source has not moved, so changing the quality or the widths still forces
   * a full regeneration.
   */
  optionsChangedAt = 0,
  /** Regenerates every variant, ignoring the ones already up to date. */
  force = false,
  concurrency = defaultConcurrency(),
}) {
  validateOptions({ widths, quality, maxVariantBytes })

  if (force) {
    await rm(outputRoot, { recursive: true, force: true })
  }

  let sources
  try {
    sources = await findRasterImages(sourceRoot, outputRoot)
  } catch (error) {
    throw new Error(
      `Unable to read responsive image sources from ${sourceRoot}.`,
      { cause: error },
    )
  }

  if (sources.length === 0) {
    throw new Error(`No raster image found in ${sourceRoot}.`)
  }

  const expectedPaths = new Set()
  const staleVariants = []

  for (const sourcePath of sources) {
    let sourceStats
    try {
      sourceStats = await stat(sourcePath)
    } catch (error) {
      throw new Error(
        `Unable to inspect responsive image source ${sourcePath}.`,
        { cause: error },
      )
    }

    const freshFrom = Math.max(sourceStats.mtimeMs, optionsChangedAt)
    const sourceVariants = []

    for (const width of widths) {
      const variantPath = getVariantPath(
        sourcePath,
        sourceRoot,
        outputRoot,
        width,
      )

      if (expectedPaths.has(variantPath)) {
        throw new Error(
          `Responsive image output collision detected: ${variantPath}.`,
        )
      }
      expectedPaths.add(variantPath)

      let isUpToDate
      try {
        isUpToDate = (await stat(variantPath)).mtimeMs >= freshFrom
      } catch {
        isUpToDate = false
      }

      if (!isUpToDate) sourceVariants.push({ sourcePath, variantPath, width })
    }

    if (sourceVariants.length === 0) continue

    // Only re-read the header of a source that actually has work to do: an
    // untouched source already produced its variants on an earlier run.
    let metadata
    try {
      metadata = await sharp(sourcePath).metadata()
    } catch (error) {
      throw new Error(
        `Unable to inspect responsive image source ${sourcePath}.`,
        {
          cause: error,
        },
      )
    }

    if (!metadata.width || !metadata.height) {
      throw new Error(
        `Responsive image source has no dimensions: ${sourcePath}.`,
      )
    }

    staleVariants.push(...sourceVariants)
  }

  // One libvips thread per job: the pool below already saturates the cores,
  // and stacking sharp's own threads on top of it only adds contention.
  sharp.concurrency(1)

  await mapWithConcurrency(
    staleVariants,
    concurrency,
    async ({ sourcePath, variantPath, width }) => {
      await mkdir(path.dirname(variantPath), { recursive: true })

      try {
        await sharp(sourcePath)
          .resize({ width })
          .webp({ quality, effort: 4, smartSubsample: true })
          .toFile(variantPath)
      } catch (error) {
        throw new Error(
          `Unable to generate ${width}px responsive variant for ${sourcePath}.`,
          { cause: error },
        )
      }
    },
  )

  // The budget is checked on every variant, not only the ones just rendered:
  // a cached variant has to keep honouring it too.
  for (const variantPath of expectedPaths) {
    const variantStats = await stat(variantPath)
    if (variantStats.size > maxVariantBytes) {
      throw new Error(
        `Responsive image exceeds the ${maxVariantBytes}-byte budget: ${variantPath} (${variantStats.size} bytes).`,
      )
    }
  }

  // Prune the variants of a renamed or deleted source: they would otherwise
  // ship in the export.
  const orphans = (await findExistingFiles(outputRoot)).filter(
    (existingPath) => !expectedPaths.has(existingPath),
  )
  for (const orphanPath of orphans) {
    await unlink(orphanPath)
  }
  if (orphans.length > 0) await removeEmptyDirectories(outputRoot)

  return {
    sourceCount: sources.length,
    generatedCount: staleVariants.length,
    skippedCount: expectedPaths.size - staleVariants.length,
    prunedCount: orphans.length,
  }
}

function defaultConcurrency() {
  const cores = os.availableParallelism?.() ?? os.cpus().length
  return Math.max(1, cores)
}

async function main() {
  const projectRoot = process.cwd()
  const sourceRoot = path.resolve(
    projectRoot,
    responsiveImageConfig.sourceDirectory,
  )
  const outputRoot = path.resolve(
    projectRoot,
    responsiveImageConfig.outputDirectory,
  )
  const configPath = path.resolve(projectRoot, 'config/responsive-images.mjs')
  const optionsChangedAt = await stat(configPath).then(
    ({ mtimeMs }) => mtimeMs,
    () => 0,
  )

  const result = await generateResponsiveImages({
    sourceRoot,
    outputRoot,
    widths: responsiveImageWidths,
    quality: responsiveImageConfig.quality,
    maxVariantBytes: responsiveImageConfig.maxVariantBytes,
    optionsChangedAt,
    force: process.env.RESPONSIVE_IMAGES_FORCE === '1',
  })

  const details = [
    `${result.generatedCount} generated`,
    `${result.skippedCount} up to date`,
    ...(result.prunedCount > 0 ? [`${result.prunedCount} pruned`] : []),
  ].join(', ')

  process.stdout.write(
    `Responsive variants from ${result.sourceCount} images (${responsiveImageWidths.join(', ')}px): ${details}.\n`,
  )
}

const isExecutedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href

if (isExecutedDirectly) {
  main().catch((error) => {
    const message = error instanceof Error ? error.message : String(error)
    process.stderr.write(`Responsive image generation failed: ${message}\n`)
    process.exitCode = 1
  })
}

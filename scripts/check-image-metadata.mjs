#!/usr/bin/env node

/**
 * Refuses the images of a directory (`public` by default, or the one given as
 * argument) that carry metadata (EXIF, XMP, PNG text chunks): a published
 * photo can leak a place, a device or a date. With `--strip`, removes that
 * metadata without re-encoding the pixels.
 *
 * The generated variants (`images/generated`) are skipped: sharp already
 * drops metadata there.
 */

import path from 'node:path'
import { readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const DEFAULT_ROOT = 'public'
const IMAGE_EXTENSIONS = new Set([
  '.avif',
  '.ico',
  '.jpeg',
  '.jpg',
  '.png',
  '.webp',
])
const STRIP_COMMAND = 'make images-strip'

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
])
const PNG_METADATA_CHUNKS = new Set(['tEXt', 'iTXt', 'zTXt', 'eXIf'])
const ICO_HEADER = Buffer.from([0, 0, 1, 0])
const BITMAP_HEADER_SIZE = Buffer.from([40, 0, 0, 0])
const EXIF_HEADER = 'Exif\0\0'
const XMP_HEADER = 'http://ns.adobe.com/xap/1.0/\0'

/**
 * Splits a container into `{ start, end, type }` segments covering the whole
 * file, so that metadata is found, then dropped, on the same boundaries.
 */
function pngSegments(buffer) {
  if (!buffer.subarray(0, 8).equals(PNG_SIGNATURE)) return null
  const segments = [{ start: 0, end: 8, type: 'signature' }]
  let offset = 8
  while (offset + 12 <= buffer.length) {
    const end = offset + 12 + buffer.readUInt32BE(offset)
    if (end > buffer.length) return null
    const type = buffer.toString('latin1', offset + 4, offset + 8)
    segments.push({
      start: offset,
      end,
      type,
      label: !PNG_METADATA_CHUNKS.has(type)
        ? undefined
        : type === 'eXIf'
          ? 'EXIF'
          : `PNG ${type} chunk`,
    })
    offset = end
  }
  return offset === buffer.length ? segments : null
}

function jpegSegments(buffer) {
  if (buffer.readUInt16BE(0) !== 0xffd8) return null
  const segments = [{ start: 0, end: 2, type: 'SOI' }]
  let offset = 2
  while (offset + 4 <= buffer.length && buffer[offset] === 0xff) {
    const marker = buffer[offset + 1]
    const end = offset + 2 + buffer.readUInt16BE(offset + 2)
    if (end > buffer.length) return null
    let label
    if (marker === 0xe1) {
      const payload = buffer.toString('latin1', offset + 4, offset + 4 + 29)
      if (payload.startsWith(EXIF_HEADER)) label = 'EXIF'
      else if (payload.startsWith(XMP_HEADER)) label = 'XMP'
    }
    if (marker === 0xda) {
      // Start of scan: the compressed image follows to the end of the file.
      segments.push({ start: offset, end: buffer.length, type: 'SOS' })
      return segments
    }
    segments.push({ start: offset, end, type: 'APP', label })
    offset = end
  }
  return null
}

function webpSegments(buffer) {
  if (
    buffer.length < 12 ||
    buffer.toString('latin1', 0, 4) !== 'RIFF' ||
    buffer.toString('latin1', 8, 12) !== 'WEBP'
  ) {
    return null
  }
  const segments = [{ start: 0, end: 12, type: 'RIFF' }]
  let offset = 12
  while (offset + 8 <= buffer.length) {
    const size = buffer.readUInt32LE(offset + 4)
    // RIFF chunks are padded to an even length.
    const end = Math.min(offset + 8 + size + (size % 2), buffer.length)
    const type = buffer.toString('latin1', offset, offset + 4)
    segments.push({
      start: offset,
      end,
      type,
      label: type === 'EXIF' || type === 'XMP ' ? type.trim() : undefined,
    })
    offset = end
  }
  return offset === buffer.length ? segments : null
}

/** The `Exif` and XMP items of an AVIF file, read from its `iinf` box. */
function avifLabels(buffer) {
  const labels = []
  const walk = (start, end, visit) => {
    let offset = start
    while (offset + 8 <= end) {
      const size = buffer.readUInt32BE(offset)
      const boxEnd = size === 0 ? end : offset + size
      if (size < 8 || boxEnd > end) return
      visit(
        buffer.toString('latin1', offset + 4, offset + 8),
        offset + 8,
        boxEnd,
      )
      offset = boxEnd
    }
  }
  walk(0, buffer.length, (type, start, end) => {
    if (type !== 'meta') return
    // `meta` and `iinf` are full boxes: a 4-byte version and flags field.
    walk(start + 4, end, (innerType, innerStart, innerEnd) => {
      if (innerType !== 'iinf') return
      const countSize = buffer[innerStart] === 0 ? 2 : 4
      walk(
        innerStart + 4 + countSize,
        innerEnd,
        (entryType, entryStart, entryEnd) => {
          if (entryType !== 'infe') return
          const version = buffer[entryStart]
          const idSize = version === 2 ? 2 : 4
          const typeAt = entryStart + 4 + idSize + 2
          const itemType = buffer.toString('latin1', typeAt, typeAt + 4)
          if (itemType === 'Exif') labels.push('EXIF')
          if (itemType === 'mime') {
            const contentType = buffer.toString('latin1', typeAt + 4, entryEnd)
            if (/\0?[^\0]*rdf\+xml/.test(contentType)) labels.push('XMP')
          }
        },
      )
    })
  })
  return labels
}

/**
 * The images of an icon file, in the order of its directory. The directory and
 * the images must fill the file, so that no byte goes unread.
 */
function icoImages(buffer) {
  if (buffer.length < 6 || !buffer.subarray(0, 4).equals(ICO_HEADER)) {
    return null
  }
  const directoryEnd = 6 + 16 * buffer.readUInt16LE(4)
  if (directoryEnd > buffer.length) return null
  const entries = []
  for (let entry = 6; entry < directoryEnd; entry += 16) {
    const start = buffer.readUInt32LE(entry + 12)
    entries.push({ start, end: start + buffer.readUInt32LE(entry + 8) })
  }
  let offset = directoryEnd
  for (const { start, end } of entries.toSorted((a, b) => a.start - b.start)) {
    if (start !== offset) return null
    offset = end
  }
  if (offset !== buffer.length) return null
  const images = entries.map(({ start, end }) => buffer.subarray(start, end))
  return images.every((image) => isPng(image) || isBitmap(image))
    ? images
    : null
}

function isPng(image) {
  return image.subarray(0, 8).equals(PNG_SIGNATURE)
}

/** The other format of an icon entry: its header has no field for text. */
function isBitmap(image) {
  return image.subarray(0, 4).equals(BITMAP_HEADER_SIZE)
}

function stripIco(buffer) {
  const images = icoImages(buffer)
  if (!images) throw new Error('not a valid ico file')
  const directory = Buffer.from(buffer.subarray(0, 6 + 16 * images.length))
  const kept = images.map((image) =>
    isPng(image) ? stripMetadata(image, '.png') : image,
  )
  let offset = directory.length
  kept.forEach((image, index) => {
    directory.writeUInt32LE(image.length, 6 + 16 * index + 8)
    directory.writeUInt32LE(offset, 6 + 16 * index + 12)
    offset += image.length
  })
  return Buffer.concat([directory, ...kept])
}

function segmentsOf(buffer, extension) {
  if (extension === '.png') return pngSegments(buffer)
  if (extension === '.jpg' || extension === '.jpeg') return jpegSegments(buffer)
  if (extension === '.webp') return webpSegments(buffer)
  return null
}

/** Names of the metadata an image carries, `[]` when it is clean. */
export function findMetadata(buffer, extension) {
  if (extension === '.avif') return avifLabels(buffer)
  if (extension === '.ico') {
    const images = icoImages(buffer)
    if (!images) throw new Error('not a valid ico file')
    return images.filter(isPng).flatMap((image) => findMetadata(image, '.png'))
  }
  const segments = segmentsOf(buffer, extension)
  if (!segments) throw new Error(`not a valid ${extension.slice(1)} file`)
  return segments.flatMap((segment) => (segment.label ? [segment.label] : []))
}

/** The image without its metadata; the pixel data is copied byte for byte. */
export function stripMetadata(buffer, extension) {
  if (extension === '.avif') {
    throw new Error('AVIF metadata cannot be stripped losslessly: re-export it')
  }
  if (extension === '.ico') return stripIco(buffer)
  const segments = segmentsOf(buffer, extension)
  if (!segments) throw new Error(`not a valid ${extension.slice(1)} file`)
  const kept = Buffer.concat(
    segments
      .filter((segment) => !segment.label)
      .map(({ start, end }) => buffer.subarray(start, end)),
  )
  if (extension !== '.webp') return kept

  // The RIFF size and the VP8X flags describe the chunks that were dropped.
  kept.writeUInt32LE(kept.length - 8, 4)
  const hasExtendedHeader = kept.toString('latin1', 12, 16) === 'VP8X'
  if (hasExtendedHeader) kept[20] &= ~(0x08 | 0x04)
  return kept
}

async function findImages(directory, generatedDirectory) {
  const images = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      if (entryPath !== generatedDirectory) {
        images.push(...(await findImages(entryPath, generatedDirectory)))
      }
    } else if (IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      images.push(entryPath)
    }
  }
  return images.sort()
}

async function main() {
  const args = process.argv.slice(2)
  const strip = args.includes('--strip')
  const root = path.normalize(
    args.find((argument) => !argument.startsWith('--')) ?? DEFAULT_ROOT,
  )
  if (!(await stat(root).catch(() => null))?.isDirectory()) {
    throw new Error(`${root} is not a directory`)
  }
  const images = await findImages(root, path.join(root, 'images', 'generated'))
  const dirty = []

  for (const image of images) {
    const buffer = await readFile(image)
    const extension = path.extname(image).toLowerCase()
    try {
      const labels = findMetadata(buffer, extension)
      if (labels.length === 0) continue
      dirty.push({ image, labels })
      if (strip) await writeFile(image, stripMetadata(buffer, extension))
    } catch (error) {
      throw new Error(`${image}: ${error.message}`, { cause: error })
    }
  }

  if (strip) {
    process.stdout.write(
      `Image metadata: stripped ${dirty.length} of ${images.length} images.\n`,
    )
    return
  }

  if (dirty.length > 0) {
    for (const { image, labels } of dirty) {
      process.stderr.write(`  ${image} - ${[...new Set(labels)].join(', ')}\n`)
    }
    throw new Error(
      `${dirty.length} image(s) carry metadata. Run \`${STRIP_COMMAND}\` to remove it.`,
    )
  }

  process.stdout.write(`Image metadata: ${images.length} images are clean.\n`)
}

const isExecutedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href

if (isExecutedDirectly) {
  main().catch((error) => {
    const message = error instanceof Error ? error.message : String(error)
    process.stderr.write(`Image metadata check failed: ${message}\n`)
    process.exitCode = 1
  })
}

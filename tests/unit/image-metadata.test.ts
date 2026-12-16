import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import sharp from 'sharp'
import { afterEach, describe, expect, it } from 'vitest'
import {
  findMetadata,
  stripMetadata,
} from '../../scripts/check-image-metadata.mjs'

const run = promisify(execFile)
const SCRIPT = path.resolve('scripts/check-image-metadata.mjs')
const XMP = '<x:xmpmeta xmlns:x="adobe:ns:meta/"></x:xmpmeta>'

const temporaryDirectories: string[] = []

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

function canvas() {
  return sharp({
    create: { width: 16, height: 16, channels: 3, background: '#335577' },
  })
}

function pngChunk(type: string, data: Buffer) {
  const head = Buffer.alloc(8)
  head.writeUInt32BE(data.length, 0)
  head.write(type, 4, 'latin1')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])))
  return Buffer.concat([head, data, crc])
}

/** A PNG whose text chunks sit after the pixel data, where editors put them. */
async function pngWithText(type: 'tEXt' | 'iTXt' | 'zTXt') {
  const png = await canvas().png().toBuffer()
  const text = {
    tEXt: Buffer.from('Software\0editor', 'latin1'),
    iTXt: Buffer.from('Comment\0\0\0\0\0note', 'utf8'),
    zTXt: Buffer.concat([
      Buffer.from('Comment\0\0', 'latin1'),
      deflateSync('note'),
    ]),
  }[type]
  const iend = png.length - 12
  return Buffer.concat([
    png.subarray(0, iend),
    pngChunk(type, text),
    png.subarray(iend),
  ])
}

async function pixels(image: Buffer) {
  return (await sharp(image).raw().toBuffer({ resolveWithObject: true })).data
}

describe('findMetadata', () => {
  it.each(['tEXt', 'iTXt', 'zTXt'] as const)(
    'finds a PNG %s chunk written after the pixels',
    async (type) => {
      expect(findMetadata(await pngWithText(type), '.png')).toEqual([
        `PNG ${type} chunk`,
      ])
    },
  )

  it.each([
    ['jpeg', '.jpg'],
    ['png', '.png'],
    ['webp', '.webp'],
    ['avif', '.avif'],
  ] as const)('finds the EXIF of a %s image', async (format, extension) => {
    const image = await canvas()
      .withExif({ IFD0: { Copyright: 'someone' } })
      .toFormat(format)
      .toBuffer()
    expect(findMetadata(image, extension)).toContain('EXIF')
  })

  it.each([
    ['jpeg', '.jpg'],
    ['webp', '.webp'],
    ['avif', '.avif'],
  ] as const)('finds the XMP of a %s image', async (format, extension) => {
    const image = await canvas().withXmp(XMP).toFormat(format).toBuffer()
    expect(findMetadata(image, extension)).toContain('XMP')
  })

  it.each([
    ['jpeg', '.jpg'],
    ['png', '.png'],
    ['webp', '.webp'],
    ['avif', '.avif'],
  ] as const)('accepts a clean %s image', async (format, extension) => {
    const image = await canvas().toFormat(format).toBuffer()
    expect(findMetadata(image, extension)).toEqual([])
  })

  it('refuses a truncated file instead of calling it clean', async () => {
    const png = await pngWithText('tEXt')
    expect(() => findMetadata(png.subarray(0, png.length - 5), '.png')).toThrow(
      'not a valid png file',
    )
  })
})

describe('stripMetadata', () => {
  it.each([
    ['jpeg', '.jpg'],
    ['webp', '.webp'],
  ] as const)(
    'drops EXIF and XMP of a %s image without touching the pixels',
    async (format, extension) => {
      const dirty = await canvas()
        .withExif({ IFD0: { Copyright: 'someone' } })
        .withXmp(XMP)
        .toFormat(format)
        .toBuffer()

      const clean = stripMetadata(dirty, extension)

      expect(findMetadata(clean, extension)).toEqual([])
      expect(await pixels(clean)).toEqual(await pixels(dirty))
    },
  )

  it.each(['tEXt', 'iTXt', 'zTXt'] as const)(
    'drops a PNG %s chunk without touching the pixels',
    async (type) => {
      const dirty = await pngWithText(type)

      const clean = stripMetadata(dirty, '.png')

      expect(clean.length).toBeLessThan(dirty.length)
      expect(findMetadata(clean, '.png')).toEqual([])
      expect(await pixels(clean)).toEqual(await pixels(dirty))
    },
  )

  it('clears the metadata flags of a WebP header once its chunks are gone', async () => {
    const dirty = await canvas()
      .withExif({ IFD0: { Copyright: 'someone' } })
      .withXmp(XMP)
      .webp()
      .toBuffer()
    expect(dirty.toString('latin1', 12, 16)).toBe('VP8X')

    const clean = stripMetadata(dirty, '.webp')

    // Bits 0x08 (EXIF) and 0x04 (XMP) of the VP8X flags byte.
    expect(clean[20]! & 0x0c).toBe(0)
    expect(clean.readUInt32LE(4)).toBe(clean.length - 8)
  })

  it('refuses to guess for an AVIF image', async () => {
    const image = await canvas().avif().toBuffer()
    expect(() => stripMetadata(image, '.avif')).toThrow('re-export it')
  })
})

describe('check-image-metadata command', () => {
  async function publicFixture() {
    const root = await mkdtemp(path.join(tmpdir(), 'portfolio-metadata-'))
    temporaryDirectories.push(root)
    const generated = path.join(root, 'public', 'images', 'generated')
    await mkdir(generated, { recursive: true })
    const favicon = path.join(root, 'public', 'favicon.png')
    await writeFile(favicon, await pngWithText('tEXt'))
    // The generated variants are never scanned.
    await writeFile(
      path.join(generated, 'a-w384.png'),
      await pngWithText('tEXt'),
    )
    return { root, favicon }
  }

  it('fails with the cleaning command, then passes once stripped', async () => {
    const { root, favicon } = await publicFixture()

    const refused = await run('node', [SCRIPT], { cwd: root }).catch(
      (error) => error,
    )
    expect(refused.code).toBe(1)
    expect(refused.stderr).toContain('public/favicon.png')
    expect(refused.stderr).not.toContain('generated')
    expect(refused.stderr).toContain('make images-strip')

    await run('node', [SCRIPT, '--strip'], { cwd: root })
    expect(findMetadata(await readFile(favicon), '.png')).toEqual([])
    await expect(run('node', [SCRIPT], { cwd: root })).resolves.toBeDefined()
  })

  it('strips the directory it is given and leaves public/ alone', async () => {
    const { root, favicon } = await publicFixture()
    const generated = path.join(root, 'out', 'images', 'generated')
    await mkdir(generated, { recursive: true })
    const exported = path.join(root, 'out', 'favicon.png')
    const variant = path.join(generated, 'a-w384.png')
    await writeFile(exported, await pngWithText('tEXt'))
    await writeFile(variant, await pngWithText('tEXt'))
    const before = await readFile(favicon)

    await run('node', [SCRIPT, 'out', '--strip'], { cwd: root })

    expect(findMetadata(await readFile(exported), '.png')).toEqual([])
    expect(await readFile(favicon)).toEqual(before)
    expect(findMetadata(await readFile(variant), '.png')).toEqual([
      'PNG tEXt chunk',
    ])
  })

  it('names the AVIF image it cannot strip losslessly', async () => {
    const { root } = await publicFixture()
    await mkdir(path.join(root, 'out'))
    await writeFile(
      path.join(root, 'out', 'photo.avif'),
      await canvas()
        .withExif({ IFD0: { Copyright: 'someone' } })
        .avif()
        .toBuffer(),
    )

    const refused = await run('node', [SCRIPT, 'out', '--strip'], {
      cwd: root,
    }).catch((error) => error)

    expect(refused.code).toBe(1)
    expect(refused.stderr).toContain('out/photo.avif')
    expect(refused.stderr).toContain('re-export it')
  })

  it('refuses a directory that does not exist', async () => {
    const { root } = await publicFixture()

    const refused = await run('node', [SCRIPT, 'out', '--strip'], {
      cwd: root,
    }).catch((error) => error)

    expect(refused.code).toBe(1)
    expect(refused.stderr).toContain('out is not a directory')
  })
})

describe('scripts/build.sh', () => {
  const build = readFileSync('scripts/build.sh', 'utf8')

  it('strips the export, not public/, before the checks that read it', () => {
    const strip = build.indexOf(
      'node scripts/check-image-metadata.mjs out --strip\n',
    )
    expect(strip).toBeGreaterThan(build.indexOf('pnpm exec next build'))
    expect(strip).toBeLessThan(build.indexOf('node scripts/csp-hashes.mjs\n'))
    expect(build).not.toContain('images:strip')
  })
})

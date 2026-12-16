import { execFile } from 'node:child_process'
import path from 'node:path'
import {
  mkdtemp,
  mkdir,
  rename,
  rm,
  stat,
  utimes,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { promisify } from 'node:util'
import sharp from 'sharp'
import { afterEach, describe, expect, it } from 'vitest'
import responsiveImageLoader from '@/lib/responsive-image-loader'
import { generateResponsiveImages } from '../../scripts/generate-responsive-images.mjs'

const temporaryDirectories = []

async function createFixture() {
  const fixtureRoot = await mkdtemp(path.join(tmpdir(), 'portfolio-images-'))
  temporaryDirectories.push(fixtureRoot)

  const sourceRoot = path.join(fixtureRoot, 'sources')
  const outputRoot = path.join(sourceRoot, 'generated')
  const sourcePath = path.join(sourceRoot, 'articles', 'cover.webp')
  await mkdir(path.dirname(sourcePath), { recursive: true })
  await sharp({
    create: {
      width: 1000,
      height: 500,
      channels: 3,
      background: '#20231f',
    },
  })
    .webp()
    .toFile(sourcePath)

  return { sourceRoot, outputRoot, sourcePath }
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

describe('responsive images', () => {
  it('generates the configured local WebP variants', async () => {
    const { sourceRoot, outputRoot } = await createFixture()

    await expect(
      generateResponsiveImages({
        sourceRoot,
        outputRoot,
        widths: [384, 640, 960],
        quality: 80,
        maxVariantBytes: 120 * 1024,
      }),
    ).resolves.toEqual({
      sourceCount: 1,
      generatedCount: 3,
      skippedCount: 0,
      prunedCount: 0,
    })

    for (const width of [384, 640, 960]) {
      const variantPath = path.join(
        outputRoot,
        'articles',
        `cover-w${width}.webp`,
      )
      const metadata = await sharp(variantPath).metadata()
      expect(metadata.width).toBe(width)
      await expect(stat(variantPath)).resolves.toBeDefined()
    }
  })

  it('reuses the variants that are already up to date', async () => {
    const { sourceRoot, outputRoot } = await createFixture()
    const options = {
      sourceRoot,
      outputRoot,
      widths: [384, 640],
      quality: 80,
      maxVariantBytes: 120 * 1024,
    }

    await generateResponsiveImages(options)

    await expect(generateResponsiveImages(options)).resolves.toMatchObject({
      generatedCount: 0,
      skippedCount: 2,
    })
  })

  it('regenerates a variant whose source changed', async () => {
    const { sourceRoot, outputRoot, sourcePath } = await createFixture()
    const options = {
      sourceRoot,
      outputRoot,
      widths: [384, 640],
      quality: 80,
      maxVariantBytes: 120 * 1024,
    }

    await generateResponsiveImages(options)
    const future = new Date(Date.now() + 60_000)
    await utimes(sourcePath, future, future)

    await expect(generateResponsiveImages(options)).resolves.toMatchObject({
      generatedCount: 2,
      skippedCount: 0,
    })
  })

  it('regenerates everything when the render options changed', async () => {
    const { sourceRoot, outputRoot } = await createFixture()
    const options = {
      sourceRoot,
      outputRoot,
      widths: [384, 640],
      quality: 80,
      maxVariantBytes: 120 * 1024,
    }

    await generateResponsiveImages(options)

    await expect(
      generateResponsiveImages({
        ...options,
        optionsChangedAt: Date.now() + 60_000,
      }),
    ).resolves.toMatchObject({ generatedCount: 2, skippedCount: 0 })
  })

  it('prunes the variants of a source that no longer exists', async () => {
    const { sourceRoot, outputRoot, sourcePath } = await createFixture()
    const options = {
      sourceRoot,
      outputRoot,
      widths: [384],
      quality: 80,
      maxVariantBytes: 120 * 1024,
    }

    await generateResponsiveImages(options)
    await rename(
      sourcePath,
      path.join(path.dirname(sourcePath), 'renamed.webp'),
    )

    await expect(generateResponsiveImages(options)).resolves.toMatchObject({
      generatedCount: 1,
      prunedCount: 1,
    })
    await expect(
      stat(path.join(outputRoot, 'articles', 'cover-w384.webp')),
    ).rejects.toThrow()
  })

  it('fails with an actionable error when a variant exceeds its budget', async () => {
    const { sourceRoot, outputRoot } = await createFixture()

    await expect(
      generateResponsiveImages({
        sourceRoot,
        outputRoot,
        widths: [384],
        quality: 80,
        maxVariantBytes: 1,
      }),
    ).rejects.toThrow('Responsive image exceeds the 1-byte budget')
  })

  it('maps only local raster sources to generated variants', () => {
    expect(
      responsiveImageLoader({
        src: '/images/projects/homelab/homelab.webp',
        width: 640,
        quality: 80,
      }),
    ).toBe('/images/generated/projects/homelab/homelab-w640.webp')
    expect(
      responsiveImageLoader({
        src: '/images/about/mesh-balise.svg',
        width: 640,
        quality: 80,
      }),
    ).toBe('/images/about/mesh-balise.svg')
    expect(
      responsiveImageLoader({
        src: 'https://example.com/cover.webp',
        width: 640,
        quality: 80,
      }),
    ).toBe('https://example.com/cover.webp')
  })
})

describe('export check (links and served image budget)', () => {
  const script = path.resolve('scripts/check-internal-links.mjs')
  const run = promisify(execFile)

  async function exportCheck(page, files = {}, trackingScript = '') {
    const root = await mkdtemp(path.join(tmpdir(), 'portfolio-export-'))
    temporaryDirectories.push(root)
    const all = { 'index.html': page, ...files }

    for (const [name, content] of Object.entries(all)) {
      const target = path.join(root, 'out', name)
      await mkdir(path.dirname(target), { recursive: true })
      await writeFile(target, content)
    }

    const env = {
      ...process.env,
      NEXT_PUBLIC_UMAMI_SCRIPT_URL: trackingScript,
    }

    return run('node', [script], { cwd: root, env }).then(
      ({ stdout }) => ({ code: 0, stdout, stderr: '' }),
      (error) => ({ code: error.code, stdout: '', stderr: error.stderr }),
    )
  }

  const variant = 'x'.repeat(10)
  const original = Buffer.alloc(121 * 1024)

  it('accepts variants that exist in srcset, imagesrcset and poster', async () => {
    const result = await exportCheck(
      '<img srcset="/images/generated/a-w384.webp 384w, /images/generated/a-w640.webp 640w" src="/images/generated/a-w384.webp"><link rel="preload" as="image" imageSrcSet="/images/generated/a-w640.webp 640w"><video poster="/images/generated/a-w640.webp"></video>',
      {
        'images/generated/a-w384.webp': variant,
        'images/generated/a-w640.webp': variant,
      },
    )

    expect(result.code).toBe(0)
  })

  it.each([
    [
      'a srcset candidate',
      '<img srcset="/images/generated/a-w384.webp 384w, /images/generated/a-w640.webp 640w">',
    ],
    [
      'an imagesrcset candidate',
      '<link rel="preload" as="image" imageSrcSet="/images/generated/a-w384.webp 384w, /images/generated/a-w640.webp 640w">',
    ],
    ['a poster', '<video poster="/images/generated/a-w640.webp"></video>'],
  ])('refuses %s that points at nothing', async (_name, page) => {
    const result = await exportCheck(page, {
      'images/generated/a-w384.webp': variant,
    })

    expect(result.code).toBe(1)
    expect(result.stderr).toContain('/images/generated/a-w640.webp')
  })

  it('refuses an oversized image that a page payload asks to preload', async () => {
    const result = await exportCheck('<p>no image here</p>', {
      'blog/index.txt':
        ':HL["/images/blog/cover.webp","image",{"fetchPriority":"high"}]\n',
      'images/blog/cover.webp': original,
    })

    expect(result.code).toBe(1)
    expect(result.stderr).toContain('/images/blog/cover.webp')
  })

  it('refuses an image served outside the variants above the budget', async () => {
    const result = await exportCheck('<img src="/images/blog/cover.webp">', {
      'images/blog/cover.webp': original,
    })

    expect(result.code).toBe(1)
    expect(result.stderr).toContain('/images/blog/cover.webp')
    expect(result.stderr).toContain('exceed the 122880-byte budget')
  })

  it('accepts an image served outside the variants under the budget', async () => {
    const result = await exportCheck('<img src="/images/blog/cover.webp">', {
      'images/blog/cover.webp': variant,
    })

    expect(result.code).toBe(0)
  })

  it('accepts the tracking script that only the proxy serves', async () => {
    const result = await exportCheck(
      '<link rel="preload" href="/relay/script.js" as="script">',
      {},
      '/relay/script.js',
    )

    expect(result.code).toBe(0)
  })

  it.each([
    ['another file of the relay', '/relay/other.js', '/relay/script.js'],
    ['the relay itself', '/relay/', '/relay/script.js'],
    ['the script of a build without analytics', '/relay/script.js', ''],
    [
      'the script when analytics has its own domain',
      '/relay/script.js',
      'https://analytics.example.com/relay/script.js',
    ],
  ])('refuses a dead link to %s', async (_name, href, trackingScript) => {
    const result = await exportCheck(
      `<a href="${href}">link</a>`,
      {},
      trackingScript,
    )

    expect(result.code).toBe(1)
    expect(result.stderr).toContain(href)
  })

  it('refuses a link to a directory that holds no index.html', async () => {
    const result = await exportCheck('<a href="/papers/">papers</a>', {
      'papers/a.pdf': variant,
    })

    expect(result.code).toBe(1)
    expect(result.stderr).toContain('/papers/')
  })

  it.each([
    ['a file', '/a.txt', { 'a.txt': variant }],
    ['a .html page', '/about', { 'about.html': variant }],
    ['a directory index', '/blog/', { 'blog/index.html': variant }],
    [
      'a directory index without slash',
      '/blog',
      { 'blog/index.html': variant },
    ],
  ])('accepts a link that Nginx serves as %s', async (_name, href, files) => {
    const result = await exportCheck(`<a href="${href}">link</a>`, files)

    expect(result.code).toBe(0)
  })
})

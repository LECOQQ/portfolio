import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MdxImage } from '@/components/mdx/image'

describe('MdxImage', () => {
  const src = '/images/blog/article/figure.webp'

  it('serves the image through its responsive variants, lazily', () => {
    render(<MdxImage src={src} alt="A figure." />)

    const image = screen.getByRole('img', { name: 'A figure.' })
    expect(image.getAttribute('srcset')).toContain(encodeURIComponent(src))
    expect(image.getAttribute('srcset')).toContain('640w')
    expect(image).toHaveAttribute('sizes')
    expect(image).toHaveAttribute('loading', 'lazy')
  })

  it('keeps only the dimensions the author wrote', () => {
    const { rerender } = render(<MdxImage src={src} alt="A figure." />)

    expect(screen.getByRole('img')).not.toHaveAttribute('width')
    expect(screen.getByRole('img')).not.toHaveAttribute('height')

    rerender(<MdxImage src={src} alt="A figure." width={562} height={750} />)

    expect(screen.getByRole('img')).toHaveAttribute('width', '562')
    expect(screen.getByRole('img')).toHaveAttribute('height', '750')
  })

  it('keeps an empty alt for a decorative image', () => {
    const { container } = render(<MdxImage src={src} />)

    expect(container.querySelector('img')).toHaveAttribute('alt', '')
  })
})

import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProjectCover } from '@/features/projects/ui/project-cover'

describe('ProjectCover', () => {
  it('renders the cover edge-to-edge when there is no backdrop', () => {
    render(
      <ProjectCover
        src="/images/projects/demo/cover.webp"
        alt="Cover"
        sizes="100vw"
      />,
    )

    const image = screen.getByRole('img', { name: 'Cover' })
    expect(image.getAttribute('src')).toContain(
      encodeURIComponent('/images/projects/demo/cover.webp'),
    )
    expect(
      screen.queryAllByRole('presentation', { hidden: true }),
    ).toHaveLength(0)
  })

  it('layers the cover over a decorative backdrop when one is set', () => {
    render(
      <ProjectCover
        src="/images/projects/demo/cover.webp"
        alt="Cover"
        backdropSrc="/images/projects/demo/backdrop.jpg"
        sizes="100vw"
      />,
    )

    const image = screen.getByRole('img', { name: 'Cover' })
    expect(image.getAttribute('src')).toContain(
      encodeURIComponent('/images/projects/demo/cover.webp'),
    )
    const backdrops = screen.getAllByRole('presentation', { hidden: true })
    expect(
      backdrops.some((el) =>
        el
          .getAttribute('src')
          ?.includes(encodeURIComponent('/images/projects/demo/backdrop.jpg')),
      ),
    ).toBe(true)
  })
})

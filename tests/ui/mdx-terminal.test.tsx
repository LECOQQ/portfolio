import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Terminal } from '@/components/mdx/terminal'
import { useMDXComponents } from '@/mdx-components'

describe('Terminal', () => {
  it('preserves a command output inside a semantic terminal region', () => {
    const { container } = render(
      <Terminal command="qbit-ops status" output={'Connected\n50 torrents'} />,
    )

    const terminal = screen.getByRole('region', { name: 'Terminal' })
    const prompt = screen.getByText('$')
    const code = container.querySelector('pre')
    const controls = container.querySelectorAll('[data-terminal-control]')

    expect(terminal).toHaveTextContent('$ qbit-ops status')
    expect(prompt).toHaveClass('text-site-accent')
    expect(prompt).toHaveAttribute('aria-hidden', 'true')
    expect(code?.textContent).toContain('Connected\n50 torrents')
    expect(
      Array.from(controls, (control) =>
        control.getAttribute('data-terminal-control'),
      ),
    ).toEqual(['close', 'minimize', 'expand'])
    expect(controls[0]).toHaveClass('bg-terracotta')
  })

  it('is available to authored MDX without a local import', () => {
    expect(useMDXComponents({}).Terminal).toBe(Terminal)
  })
})

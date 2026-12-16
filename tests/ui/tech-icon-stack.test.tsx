import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TechIconStack } from '@/features/projects/ui/tech-icon-stack'

const stack = ['Python', 'Docker', 'Redis', 'Nginx', 'Git', 'Linux', 'Bash']

describe('TechIconStack', () => {
  it('shows the limit at most, then names the others behind a count', () => {
    render(<TechIconStack stack={stack} limit={5} />)

    expect(screen.getByLabelText('Python')).toBeInTheDocument()
    expect(screen.queryByLabelText('Linux')).toBeNull()
    expect(
      screen.getByRole('img', { name: '+2 (Linux, Bash)' }),
    ).toHaveTextContent('+2')
  })

  it('shows a single extra icon rather than a +1 chip', () => {
    render(<TechIconStack stack={stack.slice(0, 6)} limit={5} />)

    expect(screen.getByLabelText('Linux')).toBeInTheDocument()
    expect(screen.queryByText(/^\+\d+$/)).toBeNull()
  })

  it('shows the whole stack without a limit', () => {
    render(<TechIconStack stack={stack} />)

    expect(screen.getByLabelText('Bash')).toBeInTheDocument()
    expect(screen.queryByText(/^\+\d+$/)).toBeNull()
  })
})

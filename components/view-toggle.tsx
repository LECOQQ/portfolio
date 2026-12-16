import { LayoutGrid, Rows3 } from 'lucide-react'
import type { IndexView } from '@/lib/index-view'

type ViewToggleProps = {
  view: IndexView
  onChange: (_view: IndexView) => void
  labels: {
    group: string
    cards: string
    table: string
  }
}

/**
 * Cards or table, as a small segmented control of two icons: each one named
 * for assistive technologies and on hover, the current one on a soft ground.
 */
export function ViewToggle({ view, onChange, labels }: ViewToggleProps) {
  const options = [
    { value: 'cards', label: labels.cards, Icon: LayoutGrid },
    { value: 'table', label: labels.table, Icon: Rows3 },
  ] as const

  return (
    <div
      role="group"
      aria-label={labels.group}
      className="flex shrink-0 items-center gap-0.5"
    >
      {options.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={view === value}
          aria-label={label}
          title={label}
          onClick={() => onChange(value)}
          className={`focus-visible:ring-site-accent/40 grid size-8 cursor-pointer place-items-center rounded-lg transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none ${
            view === value
              ? 'text-site-foreground bg-white/8'
              : 'text-site-foreground/45 hover:text-site-foreground'
          }`}
        >
          <Icon aria-hidden="true" size={16} />
        </button>
      ))}
    </div>
  )
}

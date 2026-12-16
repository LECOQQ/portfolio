'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import {
  appliesOn,
  type DevCommand,
  filterDevCommands,
  readDevCommand,
} from '@/features/dev-tools/application/dev-commands'
import { runDevCommand } from '@/features/dev-tools/ui/run-dev-command'
import { localizePath, stripLocalePrefix, type Locale } from '@/lib/i18n'

function openDialog(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return
  if (typeof dialog.showModal === 'function') dialog.showModal()
  else dialog.setAttribute('open', '')
}

function closeDialog(dialog: HTMLDialogElement | null) {
  if (!dialog?.open) return
  if (typeof dialog.close === 'function') dialog.close()
  else dialog.removeAttribute('open')
}

type DevPaletteProps = {
  locale: Locale
}

/**
 * Cmd+K or Ctrl+K under next dev: puts the page in one of the UI
 * states of features/dev-tools/application/dev-commands.ts. Mounted by
 * ui/dev-tools.tsx, which keeps it out of the export.
 */
export function DevPalette({ locale }: DevPaletteProps) {
  const router = useRouter()
  const pathname = usePathname()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const listId = useId()
  const commands = filterDevCommands(query)
  const active = commands[Math.min(activeIndex, commands.length - 1)]

  const perform = (command: DevCommand) => {
    if (!appliesOn(command, stripLocalePrefix(pathname))) {
      const page = command.pages?.[0] ?? '/'
      router.push(`${localizePath(page, locale)}?dev=${command.id}`)
      return
    }
    runDevCommand(command.id, {
      pathname,
      navigate: (href) => router.push(href),
    })
  }

  const choose = (command: DevCommand) => {
    closeDialog(dialogRef.current)
    perform(command)
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        openDialog(dialogRef.current)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // `?dev=<id>` runs a command once the page is there, then leaves the URL.
  useEffect(() => {
    const command = readDevCommand(window.location.search)
    if (!command) return

    const url = new URL(window.location.href)
    url.searchParams.delete('dev')
    window.history.replaceState(window.history.state, '', url)
    runDevCommand(command.id, {
      pathname,
      navigate: (href) => router.push(href),
    })
  }, [pathname, router])

  return (
    <dialog
      ref={dialogRef}
      data-dev-palette
      aria-label="Palette de dev"
      className="text-site-foreground m-auto mt-[15vh] w-[min(32rem,calc(100vw-2rem))] border-0 bg-transparent p-0 backdrop:bg-black/65 backdrop:backdrop-blur-[2px]"
      onClose={() => {
        setQuery('')
        setActiveIndex(0)
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeDialog(dialogRef.current)
      }}
    >
      <div className="bg-site-background/97 rounded-[1.3rem] border border-white/8 p-5 shadow-[0_18px_52px_rgb(0_0_0/0.32)] backdrop-blur-xl">
        <p className="font-identity text-site-accent text-xs font-semibold tracking-widest uppercase">
          Mode dev
        </p>
        <input
          role="combobox"
          aria-label="État à afficher"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={active ? `${listId}-${active.id}` : undefined}
          autoComplete="off"
          placeholder="Afficher un état…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveIndex(0)
          }}
          onKeyDown={(event) => {
            if (commands.length === 0) return
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              const step = event.key === 'ArrowDown' ? 1 : -1
              setActiveIndex(
                (current) =>
                  (current + step + commands.length) % commands.length,
              )
            } else if (event.key === 'Enter' && active) {
              event.preventDefault()
              choose(active)
            }
          }}
          className="text-site-foreground placeholder:text-site-foreground/30 focus:border-site-accent/40 focus:ring-site-accent/30 bg-site-background mt-3 h-10 w-full rounded-xl border border-white/7 px-3 text-sm transition outline-none focus:ring-2"
        />
        <ul
          id={listId}
          role="listbox"
          aria-label="États de l’interface"
          className="mt-3 max-h-80 overflow-y-auto"
        >
          {commands.map((command) => (
            <li
              key={command.id}
              id={`${listId}-${command.id}`}
              role="option"
              aria-selected={command === active}
              onMouseEnter={() => setActiveIndex(commands.indexOf(command))}
              onClick={() => choose(command)}
              className={`flex cursor-pointer items-baseline justify-between gap-4 rounded-lg px-3 py-2 text-sm transition-colors ${
                command === active
                  ? 'text-site-accent bg-white/8'
                  : 'text-site-foreground/70'
              }`}
            >
              <span className="font-identity font-medium">{command.label}</span>
              <code className="text-site-foreground/35 shrink-0 text-xs">
                ?dev={command.id}
              </code>
            </li>
          ))}
          {commands.length === 0 ? (
            <li className="text-site-foreground/45 px-3 py-2 text-sm">
              Aucun état ne correspond.
            </li>
          ) : null}
        </ul>
        <div className="mt-4 flex justify-end">
          <Link
            href="/dev/ui"
            onClick={() => closeDialog(dialogRef.current)}
            className="group/cta font-identity text-site-accent/75 hover:text-site-accent inline-flex items-center gap-1.5 text-sm font-medium transition-colors duration-300"
          >
            <span className="relative">
              Catalogue des composants
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-0.5 w-0 bg-current transition-[width] duration-300 ease-out group-hover/cta:w-full motion-reduce:transition-none"
              />
            </span>
            <ArrowRight aria-hidden="true" size={15} strokeWidth={2} />
          </Link>
        </div>
      </div>
    </dialog>
  )
}

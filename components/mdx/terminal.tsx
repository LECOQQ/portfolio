type TerminalProps = {
  command: string
  output: string
}

/** Displays a command and its output in a terminal-styled MDX card. */
export function Terminal({ command, output }: TerminalProps) {
  return (
    <section
      aria-label="Terminal"
      className="not-prose my-7 overflow-hidden rounded-2xl border border-white/7 bg-white/4.5 shadow-[0_12px_36px_rgb(0_0_0/0.16)]"
    >
      <div
        aria-hidden="true"
        className="grid h-10 grid-cols-[1fr_auto_1fr] items-center border-b border-white/7 bg-white/4 px-4"
      >
        <span className="flex gap-1.5">
          <span
            data-terminal-control="close"
            className="bg-terracotta size-2.5 rounded-full shadow-[0_0_0_1px_rgb(255_255_255/0.08)]"
          />
          <span
            data-terminal-control="minimize"
            className="bg-ochre size-2.5 rounded-full shadow-[0_0_0_1px_rgb(255_255_255/0.08)]"
          />
          <span
            data-terminal-control="expand"
            className="bg-sage size-2.5 rounded-full shadow-[0_0_0_1px_rgb(255_255_255/0.08)]"
          />
        </span>
        <span className="font-identity text-site-foreground/45 text-xs font-medium tracking-wide">
          Terminal
        </span>
      </div>

      <pre className="text-site-foreground/90 m-0 overflow-x-auto bg-transparent p-4 font-mono text-sm leading-relaxed sm:p-5">
        <code className="font-inherit">
          <span className="block whitespace-pre">
            <span aria-hidden="true" className="text-site-accent font-semibold">
              $
            </span>{' '}
            {command}
          </span>
          <span className="text-site-foreground/65 mt-3 block whitespace-pre">
            {output}
          </span>
        </code>
      </pre>
    </section>
  )
}

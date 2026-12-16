'use client'

import { Check, Copy } from 'lucide-react'
import { useId, useState } from 'react'
import { copyToClipboard } from '@/lib/copy-to-clipboard'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

const COPY_FEEDBACK_DURATION_MS = 2000

type CopyStatus = 'idle' | 'copied' | 'failed'

type FeedAddressProps = {
  address: string
  locale?: Locale
}

/**
 * The feed address as a small block beside the page title: a label, then the
 * address (selected whole in one click) followed by an icon button that copies
 * it, with the same tooltip as the RSS button of the blog header.
 */
export function FeedAddress({
  address,
  locale = DEFAULT_LOCALE,
}: FeedAddressProps) {
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')
  const messages = getUiMessages(locale).blog.feedPage
  const labelId = useId()
  const tooltipId = useId()
  const copied = copyStatus === 'copied'

  const handleCopy = async () => {
    const succeeded = await copyToClipboard(address)

    setCopyStatus(succeeded ? 'copied' : 'failed')
    window.setTimeout(() => setCopyStatus('idle'), COPY_FEEDBACK_DURATION_MS)
  }

  return (
    <div role="group" aria-labelledby={labelId} className="min-w-0">
      <p
        id={labelId}
        className="font-identity text-site-label text-xs font-semibold tracking-[0.14em] uppercase"
      >
        {messages.address}
      </p>
      <div className="mt-1.5 flex items-center gap-1">
        <p className="text-site-foreground/85 min-w-0 text-sm break-all select-all">
          {address}
        </p>
        <div className="group relative -mr-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            aria-label={messages.copyLabel}
            aria-describedby={tooltipId}
            className={`flex size-8 cursor-pointer items-center justify-center rounded-lg transition-colors duration-300 hover:bg-white/9 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none ${copied ? 'text-site-accent' : 'text-site-foreground/60 hover:text-site-accent'}`}
          >
            {copied ? (
              <Check aria-hidden="true" size={15} strokeWidth={2} />
            ) : (
              <Copy aria-hidden="true" size={15} strokeWidth={1.7} />
            )}
          </button>
          <div
            id={tooltipId}
            role="tooltip"
            className={`bg-site-background/80 pointer-events-none absolute top-[calc(100%+0.5rem)] right-0 w-max rounded-xl border border-white/7 px-3 py-2 shadow-[0_12px_36px_rgb(0_0_0/0.18)] backdrop-blur-xl group-focus-within:block group-hover:block ${copied ? 'block' : 'hidden'}`}
          >
            <p className="font-identity text-site-foreground/50 text-xs tracking-[0.08em] whitespace-nowrap [font-variant-caps:small-caps]">
              {copied ? messages.copiedShort : messages.copyLabel}
            </p>
          </div>
        </div>
      </div>

      {copied && (
        <span className="sr-only" role="status">
          {messages.copied}
        </span>
      )}
      {copyStatus === 'failed' && (
        <p
          role="status"
          className="font-identity text-terracotta/85 mt-1 text-xs"
        >
          {messages.copyFailed}
        </p>
      )}
    </div>
  )
}

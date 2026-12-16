'use client'

import { Check, Copy } from 'lucide-react'
import { useId, useState } from 'react'
import { FaGithub, FaLinkedinIn } from 'react-icons/fa6'
import { SiGitea } from 'react-icons/si'
import type {
  Contact,
  ContactSocial,
} from '@/features/contact/application/contact'
import { MakerWorldIcon } from '@/ui/maker-world-icon'
import { copyToClipboard } from '@/lib/copy-to-clipboard'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

const COPY_FEEDBACK_DURATION_MS = 2000

const labelClassName =
  'font-identity text-site-label text-xs font-semibold tracking-[0.14em] uppercase'

function SocialIcon({ icon }: { icon: ContactSocial['icon'] }) {
  switch (icon) {
    case 'github':
      return <FaGithub aria-hidden="true" size={17} />
    case 'gitea':
      return <SiGitea aria-hidden="true" size={17} />
    case 'linkedin':
      return <FaLinkedinIn aria-hidden="true" size={17} />
    case 'makerworld':
      return <MakerWorldIcon aria-hidden="true" size={17} />
  }
}

type ContactCardProps = {
  contact: Contact
  locale?: Locale
}

type CopyStatus = 'idle' | 'copied' | 'failed'

/**
 * The ways to reach me, centred under the page title, in the pattern of the
 * feed address: a small olive label, the address itself as the link that
 * writes to me, an icon button that copies it, then the networks.
 */
export function ContactCard({
  contact,
  locale = DEFAULT_LOCALE,
}: ContactCardProps) {
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')
  const messages = getUiMessages(locale).contact
  const labelId = useId()
  const tooltipId = useId()
  const copied = copyStatus === 'copied'

  const handleCopy = async () => {
    if (!contact.email) return

    const succeeded = await copyToClipboard(contact.email)

    setCopyStatus(succeeded ? 'copied' : 'failed')
    window.setTimeout(() => setCopyStatus('idle'), COPY_FEEDBACK_DURATION_MS)
  }

  return (
    <div data-particle-foreground data-particle-muted className="min-w-0">
      {contact.email && (
        <div role="group" aria-labelledby={labelId}>
          <p id={labelId} className={labelClassName}>
            {messages.emailLabel}
          </p>
          {/* Padded by the copy button's width, so the address itself is centred. */}
          <div className="mt-2 flex items-center justify-center gap-1 pl-8">
            <a
              href={`mailto:${contact.email}`}
              className="font-identity text-site-foreground hover:text-site-accent min-w-0 text-xl font-semibold tracking-tight break-all transition-colors duration-300 sm:text-2xl"
            >
              {contact.email}
            </a>
            <div className="group relative shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                aria-label={`${messages.copyEmail} ${contact.email}`}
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
                  {copied ? messages.copiedShort : messages.copyEmail}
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
      )}

      <nav aria-labelledby={`${labelId}-networks`} className="mt-8">
        <p id={`${labelId}-networks`} className={labelClassName}>
          {messages.networks}
        </p>
        <ul className="mt-1.5 flex items-center justify-center gap-1">
          {contact.socials.map((social) => (
            <li key={social.label}>
              <a
                href={social.href}
                aria-label={social.label}
                target="_blank"
                rel="noreferrer"
                className="text-site-foreground/75 hover:text-site-accent flex size-9 items-center justify-center rounded-xl transition-colors duration-300 hover:bg-white/9 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
                data-umami-event="social-link-click"
                data-umami-event-channel={social.analyticsChannel}
                data-umami-event-location="contact"
              >
                <SocialIcon icon={social.icon} />
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

import { Mail } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { FaGithub, FaLinkedinIn } from 'react-icons/fa6'
import { SiGitea } from 'react-icons/si'
import {
  getDashboard,
  type DashboardHeroContactIcon,
} from '@/features/home/application/dashboard'
import { MakerWorldIcon } from '@/ui/maker-world-icon'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

const iconButtonClassName =
  'text-site-foreground/75 hover:text-site-accent flex size-8 items-center justify-center rounded-xl transition-colors duration-300 hover:bg-white/9 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none'

function ContactIcon({ icon }: { icon: DashboardHeroContactIcon }) {
  switch (icon) {
    case 'github':
      return <FaGithub aria-hidden="true" size={16} />
    case 'gitea':
      return <SiGitea aria-hidden="true" size={16} />
    case 'linkedin':
      return <FaLinkedinIn aria-hidden="true" size={16} />
    case 'makerworld':
      return <MakerWorldIcon aria-hidden="true" size={16} />
    case 'mail':
      return <Mail aria-hidden="true" size={16} strokeWidth={1.8} />
  }
}

type DashboardHeroCardProps = {
  locale?: Locale
}

/**
 * The portrait beside the home header, without a frame, and the contact
 * shortcuts under it. On wide screens the portrait spans the body of the
 * header and the shortcuts hang below it.
 */
export function DashboardHeroCard({
  locale = DEFAULT_LOCALE,
}: DashboardHeroCardProps) {
  const { hero } = getDashboard(locale)

  return (
    <div
      data-particle-foreground
      className="relative w-64 max-w-full md:w-[21.25rem]"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-[1.4rem] border border-white/7">
        <Image
          src={hero.photo.src}
          alt={hero.photo.alt}
          fill
          sizes="(min-width: 1024px) 340px, 60vw"
          className="object-cover saturate-[0.85]"
          fetchPriority="high"
          priority
        />
      </div>

      <div className="px-1 pt-4 md:absolute md:inset-x-0 md:top-full md:pt-3">
        <div className="-mx-1.5 flex flex-col">
          <nav
            aria-label={getUiMessages(locale).home.quickContacts}
            className="w-full"
          >
            <ul className="flex w-full items-center justify-center gap-3">
              {hero.contacts.map((contact) => {
                const isInternalRoute = contact.href.startsWith('/')

                return (
                  <li key={contact.label}>
                    {isInternalRoute ? (
                      <Link
                        href={localizePath(contact.href, locale)}
                        aria-label={contact.label}
                        className={iconButtonClassName}
                        data-umami-event="social-link-click"
                        data-umami-event-channel={contact.analyticsChannel}
                        data-umami-event-location="hero"
                      >
                        <ContactIcon icon={contact.icon} />
                      </Link>
                    ) : (
                      <a
                        href={contact.href}
                        aria-label={contact.label}
                        className={iconButtonClassName}
                        target={contact.external ? '_blank' : undefined}
                        rel={contact.external ? 'noreferrer' : undefined}
                        data-umami-event="social-link-click"
                        data-umami-event-channel={contact.analyticsChannel}
                        data-umami-event-location="hero"
                      >
                        <ContactIcon icon={contact.icon} />
                      </a>
                    )}
                  </li>
                )
              })}
            </ul>
          </nav>
        </div>
      </div>
    </div>
  )
}

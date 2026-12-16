import { Code2, Compass, Cpu, Server } from 'lucide-react'
import {
  getSkillsPlayground,
  type SkillsPlaygroundIcon,
} from '@/features/resume/application/skills-playground'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

function CategoryIcon({ icon }: { icon: SkillsPlaygroundIcon }) {
  switch (icon) {
    case 'compass':
      return <Compass aria-hidden="true" size={28} strokeWidth={1.5} />
    case 'code':
      return <Code2 aria-hidden="true" size={28} strokeWidth={1.5} />
    case 'cpu':
      return <Cpu aria-hidden="true" size={28} strokeWidth={1.5} />
    case 'server':
      return <Server aria-hidden="true" size={28} strokeWidth={1.5} />
  }
}

type AboutSkillsPlaygroundProps = {
  locale?: Locale
}

/**
 * Four editorial rows connecting each domain to its concrete skills: the
 * domain on the left, its icon centred on the title and the description, the
 * skills on the right. Not numbered, since the domains are not steps.
 */
export function AboutSkillsPlayground({
  locale = DEFAULT_LOCALE,
}: AboutSkillsPlaygroundProps) {
  const skillsPlayground = getSkillsPlayground(locale)

  return (
    <ul
      aria-label={getUiMessages(locale).about.skillDomains}
      className="lg:order-1"
    >
      {skillsPlayground.categories.map((category, index) => (
        <li key={category.id}>
          {index > 0 && (
            <div
              aria-hidden="true"
              className="via-site-accent/15 h-px bg-linear-to-r from-transparent to-transparent"
            />
          )}

          <div className="grid items-start gap-x-10 gap-y-4 py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="flex items-center gap-4">
              <span className="text-site-accent shrink-0">
                <CategoryIcon icon={category.icon} />
              </span>
              <div>
                <h3 className="font-identity text-site-foreground text-xl font-semibold tracking-tight">
                  {category.title}
                </h3>
                <p className="text-site-foreground/55 mt-1.5 text-sm leading-relaxed text-pretty">
                  {category.description}
                </p>
              </div>
            </div>

            <ul className="grid gap-3 pl-10 md:pt-1 md:pl-0">
              {category.groups.map((group) => (
                <li key={group.label}>
                  <p className="font-identity text-site-foreground/35 text-[0.65rem] font-semibold tracking-[0.16em] uppercase">
                    {group.label}
                  </p>
                  <ul className="text-site-foreground/60 mt-1 flex flex-wrap text-sm leading-relaxed">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="after:text-site-accent/45 after:mx-2 after:content-['·'] last:after:hidden"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </ul>
  )
}

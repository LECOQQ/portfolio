import type { AboutHeroAchievement } from '@/features/resume/application/about'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type AboutHeroAchievementsProps = {
  achievements: AboutHeroAchievement[]
  className?: string
  locale?: Locale
}

/**
 * The proof points beside the portrait, shown as Apple shows a product's
 * figures: the figure large, in the olive of the page's titles, its label
 * small and muted under it. Stacked on
 * a wide screen, side by side on a phone.
 */
export function AboutHeroAchievements({
  achievements,
  className = '',
  locale = DEFAULT_LOCALE,
}: AboutHeroAchievementsProps) {
  return (
    <ul
      aria-label={getUiMessages(locale).about.achievementsLabel}
      className={`grid grid-cols-3 gap-6 lg:grid-cols-1 lg:gap-8 ${className}`}
    >
      {achievements.map((achievement) => (
        <li key={achievement.id}>
          <p className="font-identity text-site-label text-2xl leading-none font-semibold tracking-tight sm:text-3xl lg:text-4xl">
            {achievement.value}
          </p>
          <p className="text-site-foreground/50 mt-2 text-sm leading-snug">
            {achievement.label}
          </p>
        </li>
      ))}
    </ul>
  )
}

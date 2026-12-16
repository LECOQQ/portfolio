import { describe, expect, it } from 'vitest'
import { getContact } from '@/features/contact/application/contact'
import { getDashboard } from '@/features/home/application/dashboard'
import { getAbout } from '@/features/resume/application/about'
import { getEducation } from '@/features/resume/application/education'
import { getProfessionalExperiences } from '@/features/resume/application/experiences'
import { getJourneyChapters } from '@/features/resume/application/journey'
import { getLandmarks } from '@/features/resume/application/landmarks'
import { getSkillsPlayground } from '@/features/resume/application/skills-playground'
import { DEFAULT_LOCALE, ENGLISH_LOCALE, locales } from '@/lib/i18n'

/**
 * The résumé, home and contact datasets are written in full per locale, so the
 * risk is drift: adding an entry to French and forgetting English. These tests
 * fail on that.
 */
const CATALOGUES = [
  { name: 'education', read: getEducation },
  { name: 'experiences', read: getProfessionalExperiences },
  { name: 'journey', read: getJourneyChapters },
] as const

describe('locale-aware résumé data', () => {
  it.each(CATALOGUES)('keeps $name aligned across locales', ({ read }) => {
    const [reference, ...others] = locales.map((locale) =>
      read(locale).map(({ id }) => id),
    )

    expect(reference!.length).toBeGreaterThan(0)
    for (const ids of others) {
      expect(ids).toEqual(reference)
    }
  })

  it('keeps the id, company and location of experiences identical across locales', () => {
    const french = getProfessionalExperiences(DEFAULT_LOCALE)
    const english = getProfessionalExperiences(ENGLISH_LOCALE)

    for (const [index, entry] of french.entries()) {
      expect(english[index]).toMatchObject({
        id: entry.id,
        company: entry.company,
        location: entry.location,
      })
    }
  })

  it('keeps the skill and about structures aligned across locales', () => {
    const categoryIds = (locale: (typeof locales)[number]) =>
      getSkillsPlayground(locale).categories.map(({ id }) => id)
    expect(categoryIds(ENGLISH_LOCALE)).toEqual(categoryIds(DEFAULT_LOCALE))

    const achievementIds = (locale: (typeof locales)[number]) =>
      getAbout(locale).hero.achievements.map(({ id }) => id)
    expect(achievementIds(ENGLISH_LOCALE)).toEqual(
      achievementIds(DEFAULT_LOCALE),
    )

    const interestIds = (locale: (typeof locales)[number]) =>
      getLandmarks(locale).interests.map(({ id }) => id)
    expect(interestIds(ENGLISH_LOCALE)).toEqual(interestIds(DEFAULT_LOCALE))
  })

  it('keeps the home and contact links identical across locales', () => {
    const french = getDashboard(DEFAULT_LOCALE)
    const english = getDashboard(ENGLISH_LOCALE)

    expect(english.intro.ctas.map(({ href }) => href)).toEqual(
      french.intro.ctas.map(({ href }) => href),
    )
    expect(english.overview.map(({ variant }) => variant)).toEqual(
      french.overview.map(({ variant }) => variant),
    )
    expect(
      getContact(ENGLISH_LOCALE).socials.map(
        ({ analyticsChannel }) => analyticsChannel,
      ),
    ).toEqual(
      getContact(DEFAULT_LOCALE).socials.map(
        ({ analyticsChannel }) => analyticsChannel,
      ),
    )
  })

  it('actually translates the editorial copy', () => {
    expect(getAbout(ENGLISH_LOCALE).hero.title).not.toBe(
      getAbout(DEFAULT_LOCALE).hero.title,
    )
    expect(getContact(ENGLISH_LOCALE).title).not.toBe(
      getContact(DEFAULT_LOCALE).title,
    )
    expect(getDashboard(ENGLISH_LOCALE).intro.pitch).not.toBe(
      getDashboard(DEFAULT_LOCALE).intro.pitch,
    )
  })
})

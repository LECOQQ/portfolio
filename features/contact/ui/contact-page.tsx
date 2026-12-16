import { getContact } from '@/features/contact/application/contact'
import { MAIN_CONTENT } from '@/lib/main-content'
import { ContactCard } from '@/features/contact/ui/contact-card'
import { ContactFaq } from '@/features/contact/ui/contact-faq'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type ContactPageProps = {
  locale?: Locale
}

/**
 * Contact page. Lives outside `app/` so the route files keep the exact props
 * contract Next.js validates for a page.
 */
export function ContactPage({ locale = DEFAULT_LOCALE }: ContactPageProps) {
  const contact = getContact(locale)

  return (
    <main
      {...MAIN_CONTENT}
      className="flex flex-1 flex-col justify-center px-6 pt-24 pb-10 sm:px-10"
    >
      <div className="mx-auto w-full max-w-6xl">
        {/* One action on this page, so it sits in the middle: the title, then
            the address. The two answers below keep the reading grid. */}
        <section
          data-particle-muted
          className="flex flex-col items-center gap-12 text-center"
        >
          <header>
            <p className="font-identity text-site-label text-sm font-semibold tracking-widest uppercase">
              {contact.eyebrow}
            </p>
            <h1 className="font-identity mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              {contact.title}
            </h1>

            <p className="text-site-foreground/65 mx-auto mt-5 max-w-xl leading-relaxed">
              {contact.description}
            </p>
            <p className="font-identity text-site-foreground/45 mt-4 text-sm tracking-[0.02em] [font-variant-caps:small-caps]">
              {contact.location}
            </p>
          </header>

          <ContactCard contact={contact} locale={locale} />
        </section>

        <section
          data-particle-muted
          aria-label={getUiMessages(locale).contact.faqLabel}
          className="mt-16 lg:mt-24"
        >
          <ContactFaq items={contact.faq} />
        </section>
      </div>
    </main>
  )
}

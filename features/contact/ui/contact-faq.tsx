import type { ContactFaqItem } from '@/features/contact/application/contact'

type ContactFaqProps = {
  items: ContactFaqItem[]
}

/**
 * Two short answers side by side, centred under the page, each marked by a
 * short olive rule: the question leads, the answer follows. Static: nothing
 * here is clickable.
 */
export function ContactFaq({ items }: ContactFaqProps) {
  return (
    <dl className="mx-auto grid max-w-3xl gap-x-12 gap-y-8 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.question} data-particle-foreground>
          <span
            aria-hidden="true"
            className="bg-site-accent/70 mb-3 block h-0.5 w-8"
          />
          <dt className="font-identity text-site-foreground text-sm font-semibold">
            {item.question}
          </dt>
          <dd className="text-site-foreground/55 mt-2 text-sm leading-relaxed">
            {item.answer}
          </dd>
        </div>
      ))}
    </dl>
  )
}

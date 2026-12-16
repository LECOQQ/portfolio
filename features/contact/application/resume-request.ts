import { z } from 'zod'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

// The Content-Security-Policy forbids eval: zod would probe `new Function`
// before its first parse, and the browser would report a violation.
z.config({ jitless: true })

const validationMessages = {
  'fr-FR': {
    identityMax: 'Le nom ou l’organisation est limité à 120 caractères.',
    emailRequired: 'Indiquez une adresse e-mail de réponse.',
    emailInvalid: 'Indiquez une adresse e-mail valide.',
    reasonMin: 'Précisez votre demande en au moins 20 caractères.',
    reasonMax: 'Le motif est limité à 800 caractères.',
    destinationInvalid: 'L’adresse de réception de la demande est invalide.',
  },
  'en-US': {
    identityMax: 'The name or organization is limited to 120 characters.',
    emailRequired: 'Enter an email address for the reply.',
    emailInvalid: 'Enter a valid email address.',
    reasonMin: 'Describe your request in at least 20 characters.',
    reasonMax: 'The request is limited to 800 characters.',
    destinationInvalid: 'The destination email address is invalid.',
  },
} as const satisfies Record<Locale, Record<string, string>>

export function createResumeRequestSchema(locale: Locale) {
  const messages = validationMessages[locale]

  return z.object({
    identity: z.string().trim().max(120, messages.identityMax),
    email: z
      .string()
      .trim()
      .min(1, messages.emailRequired)
      .email(messages.emailInvalid),
    reason: z
      .string()
      .trim()
      .min(20, messages.reasonMin)
      .max(800, messages.reasonMax),
  })
}

export function createDestinationSchema(locale: Locale) {
  return z.string().trim().email(validationMessages[locale].destinationInvalid)
}

export const resumeRequestSchema = createResumeRequestSchema(DEFAULT_LOCALE)

export type ResumeRequest = z.infer<typeof resumeRequestSchema>

/**
 * Wording of the prepared email, per locale. Domain content rather than UI
 * chrome: it never reaches the page, only the reader's email client.
 */
const emailTemplates: Record<
  Locale,
  {
    subject: string
    greeting: string
    intent: string
    identityLabel: string
    identityFallback: string
    emailLabel: string
    reasonLabel: string
    closing: string
  }
> = {
  'fr-FR': {
    subject: 'Demande de CV complet',
    greeting: 'Bonjour,',
    intent: 'Je souhaite recevoir votre CV complet.',
    identityLabel: 'Nom ou organisation :',
    identityFallback: 'Non précisé',
    emailLabel: 'Adresse de réponse :',
    reasonLabel: 'Motif et contexte :',
    closing: 'Merci.',
  },
  'en-US': {
    subject: 'Full résumé request',
    greeting: 'Hello,',
    intent: 'I would like to receive your full résumé.',
    identityLabel: 'Name or organization:',
    identityFallback: 'Not specified',
    emailLabel: 'Reply address:',
    reasonLabel: 'Reason and context:',
    closing: 'Thank you.',
  },
}

export function buildResumeRequestMailto(
  request: ResumeRequest,
  destinationEmail: string,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const destination = createDestinationSchema(locale).parse(destinationEmail)
  const template = emailTemplates[locale]
  const body = [
    template.greeting,
    '',
    template.intent,
    '',
    `${template.identityLabel} ${request.identity || template.identityFallback}`,
    `${template.emailLabel} ${request.email}`,
    '',
    template.reasonLabel,
    request.reason,
    '',
    template.closing,
  ].join('\n')

  return `mailto:${destination}?subject=${encodeURIComponent(template.subject)}&body=${encodeURIComponent(body)}`
}

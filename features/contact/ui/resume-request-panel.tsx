'use client'

import { ArrowRight, Send, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import Link from 'next/link'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  buildResumeRequestMailto,
  createDestinationSchema,
  createResumeRequestSchema,
  type ResumeRequest,
} from '@/features/contact/application/resume-request'
import { localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { siteConfig } from '@/lib/site-config'

type ResumeRequestPanelProps = {
  analyticsLocation: 'topbar' | 'about-recent-experiences'
  locale: Locale
  onClose: () => void
}

type FieldName = keyof ResumeRequest
type FieldErrors = Partial<Record<FieldName, string | undefined>>

const fieldOrder: FieldName[] = ['identity', 'email', 'reason']

const fieldClassName =
  'text-site-foreground placeholder:text-site-foreground/25 focus:border-site-accent/45 focus:ring-site-accent/20 w-full rounded-xl border border-white/8 bg-black/10 px-3 py-2.5 text-base outline-none transition focus:ring-2'

/**
 * The form of the resume request, loaded when the dialog first opens: it
 * carries the validation schema and the animation library, which no page
 * needs before then. It is unmounted on close, so every opening starts clean.
 */
export default function ResumeRequestPanel({
  analyticsLocation,
  locale,
  onClose,
}: ResumeRequestPanelProps) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formStatus, setFormStatus] = useState<string | null>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const reduceMotion = useReducedMotion()
  const id = useId()
  const messages = getUiMessages(locale).resumeRequest

  useEffect(() => {
    emailRef.current?.focus()
  }, [])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormStatus(null)

    const form = event.currentTarget
    const formData = new FormData(form)
    const result = createResumeRequestSchema(locale).safeParse({
      identity: formData.get('identity'),
      email: formData.get('email'),
      reason: formData.get('reason'),
    })

    if (!result.success) {
      const errors = result.error.flatten().fieldErrors
      setFieldErrors({
        identity: errors.identity?.[0],
        email: errors.email?.[0],
        reason: errors.reason?.[0],
      })
      setFormStatus(messages.invalidForm)
      const firstInvalid = fieldOrder.find((name) => errors[name]?.[0])
      if (firstInvalid) {
        const field = form.elements.namedItem(firstInvalid)
        if (field instanceof HTMLElement) field.focus()
      }
      return
    }

    setFieldErrors({})

    if (!siteConfig.contactEmail) {
      setFormStatus(messages.unavailable)
      return
    }

    const destination = createDestinationSchema(locale).safeParse(
      siteConfig.contactEmail,
    )
    if (!destination.success) {
      setFormStatus(
        destination.error.issues[0]?.message ?? messages.unavailable,
      )
      return
    }

    setFormStatus(messages.prepared)

    const link = document.createElement('a')
    link.href = buildResumeRequestMailto(result.data, destination.data, locale)
    link.click()
  }

  return (
    <motion.div
      data-particle-foreground
      className="bg-site-background/97 rounded-[1.3rem] border border-white/8 p-5 shadow-[0_18px_52px_rgb(0_0_0/0.32)] backdrop-blur-xl"
      initial={reduceMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-identity text-site-label text-xs font-semibold tracking-widest uppercase">
            {messages.eyebrow}
          </p>
          <h2 className="font-identity text-site-foreground mt-1.5 text-lg font-semibold">
            {messages.title}
          </h2>
          <p className="text-site-foreground/52 mt-2 text-sm leading-relaxed">
            {messages.description}
          </p>
        </div>
        <button
          type="button"
          aria-label={messages.close}
          onClick={onClose}
          className="text-site-foreground/45 hover:text-site-foreground focus-visible:ring-site-accent/40 -mt-1 -mr-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-white/8 focus-visible:ring-2 focus-visible:outline-none"
        >
          <X aria-hidden="true" size={16} strokeWidth={1.8} />
        </button>
      </div>

      <form noValidate className="mt-5 grid gap-4" onSubmit={handleSubmit}>
        <div>
          <label
            htmlFor={`identity-${id}`}
            className="font-identity text-site-foreground/68 text-xs font-medium"
          >
            {messages.identityLabel}{' '}
            <span className="text-site-foreground/35">
              ({messages.optional})
            </span>
          </label>
          <input
            id={`identity-${id}`}
            name="identity"
            type="text"
            autoComplete="organization"
            maxLength={120}
            aria-invalid={Boolean(fieldErrors.identity)}
            aria-describedby={
              fieldErrors.identity ? `identity-error-${id}` : undefined
            }
            className={`${fieldClassName} mt-1.5`}
            placeholder={messages.identityPlaceholder}
          />
          {fieldErrors.identity && (
            <p
              id={`identity-error-${id}`}
              className="text-terracotta/90 mt-1.5 text-xs"
            >
              {fieldErrors.identity}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`email-${id}`}
            className="font-identity text-site-foreground/68 text-xs font-medium"
          >
            {messages.emailLabel} <span className="text-site-label">*</span>
          </label>
          <input
            ref={emailRef}
            id={`email-${id}`}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? `email-error-${id}` : undefined
            }
            className={`${fieldClassName} mt-1.5`}
            placeholder={messages.emailPlaceholder}
          />
          {fieldErrors.email && (
            <p
              id={`email-error-${id}`}
              className="text-terracotta/90 mt-1.5 text-xs"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`reason-${id}`}
            className="font-identity text-site-foreground/68 text-xs font-medium"
          >
            {messages.reasonLabel} <span className="text-site-label">*</span>
          </label>
          <textarea
            id={`reason-${id}`}
            name="reason"
            rows={4}
            maxLength={800}
            aria-invalid={Boolean(fieldErrors.reason)}
            aria-describedby={
              fieldErrors.reason ? `reason-error-${id}` : undefined
            }
            className={`${fieldClassName} mt-1.5 resize-y`}
            placeholder={messages.reasonPlaceholder}
          />
          {fieldErrors.reason && (
            <p
              id={`reason-error-${id}`}
              className="text-terracotta/90 mt-1.5 text-xs"
            >
              {fieldErrors.reason}
            </p>
          )}
        </div>

        <p className="text-site-foreground/38 text-xs leading-relaxed">
          {messages.privacyLead}{' '}
          <Link
            href={localizePath('/privacy/#demande-du-cv-complet', locale)}
            onClick={onClose}
            className="text-site-foreground/55 hover:text-site-accent underline decoration-white/20 underline-offset-2 transition-colors"
          >
            {messages.privacyLink}
          </Link>
        </p>

        <p
          role="status"
          className="font-identity text-site-foreground/60 text-xs leading-relaxed empty:absolute"
        >
          {formStatus}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3">
          <Link
            href={localizePath('/contact', locale)}
            onClick={onClose}
            className="group/cta font-identity text-site-accent/75 hover:text-site-accent focus-visible:ring-site-accent/40 inline-flex shrink-0 items-center gap-1.5 rounded text-sm font-medium whitespace-nowrap transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none"
          >
            <span className="relative">
              {messages.contactPage}
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-0.5 w-0 bg-current transition-[width] duration-300 ease-out group-hover/cta:w-full motion-reduce:transition-none"
              />
            </span>
            <ArrowRight aria-hidden="true" size={15} strokeWidth={2} />
          </Link>
          <button
            type="submit"
            data-umami-event="cv-request-prepare"
            data-umami-event-location={analyticsLocation}
            className="font-identity bg-site-accent text-site-background ml-auto inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 text-sm font-semibold whitespace-nowrap transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
          >
            {messages.submit}
            <Send aria-hidden="true" size={14} strokeWidth={1.9} />
          </button>
        </div>
      </form>
    </motion.div>
  )
}

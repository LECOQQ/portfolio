import type { Locale } from '@/lib/i18n'

export type ResumeRequestMessages = {
  trigger: string
  eyebrow: string
  title: string
  description: string
  close: string
  identityLabel: string
  optional: string
  identityPlaceholder: string
  emailLabel: string
  emailPlaceholder: string
  reasonLabel: string
  reasonPlaceholder: string
  privacyLead: string
  privacyLink: string
  contactPage: string
  submit: string
  invalidForm: string
  unavailable: string
  prepared: string
  loading: string
  loadFailed: string
  reload: string
}

export const resumeRequest = {
  'fr-FR': {
    trigger: 'Demander le CV complet',
    eyebrow: 'Demande privée',
    title: 'Recevoir le CV complet',
    description:
      'Donnez-moi assez de contexte pour que je puisse qualifier la demande et vous répondre directement.',
    close: 'Fermer le formulaire',
    identityLabel: 'Nom ou organisation',
    optional: 'facultatif',
    identityPlaceholder: 'Votre nom, équipe ou entreprise',
    emailLabel: 'E-mail de réponse',
    emailPlaceholder: 'vous@exemple.fr',
    reasonLabel: 'Pourquoi souhaitez-vous le recevoir ?',
    reasonPlaceholder: 'Contexte, opportunité, mission ou besoin précis…',
    privacyLead:
      'Rien n’est envoyé ni stocké par ce site. Le bouton prépare un e-mail dans votre messagerie.',
    privacyLink: 'Confidentialité',
    contactPage: 'Page de contact',
    submit: 'Préparer la demande',
    invalidForm: 'Corrigez les champs indiqués avant de continuer.',
    unavailable:
      'La demande par e-mail n’est pas configurée. Utilisez la page de contact.',
    prepared: 'Votre messagerie va s’ouvrir avec la demande préparée.',
    loading: 'Chargement du formulaire…',
    loadFailed:
      'Le formulaire n’a pas pu se charger. Rechargez la page ou passez par la page de contact.',
    reload: 'Recharger la page',
  },
  'en-US': {
    trigger: 'Request the full résumé',
    eyebrow: 'Private request',
    title: 'Receive the full résumé',
    description:
      'Share enough context for me to review your request and reply directly.',
    close: 'Close the form',
    identityLabel: 'Name or organization',
    optional: 'optional',
    identityPlaceholder: 'Your name, team, or company',
    emailLabel: 'Reply email',
    emailPlaceholder: 'you@example.com',
    reasonLabel: 'Why would you like to receive it?',
    reasonPlaceholder: 'Context, opportunity, assignment, or specific need…',
    privacyLead:
      'Nothing is sent to or stored by this site. The button prepares an email in your email client.',
    privacyLink: 'Privacy',
    contactPage: 'Contact page',
    submit: 'Prepare request',
    invalidForm: 'Review the highlighted fields before continuing.',
    unavailable:
      'Email requests are not configured. Please use the contact page.',
    prepared: 'Your email client will open with the prepared request.',
    loading: 'Loading the form…',
    loadFailed:
      'The form could not load. Reload the page or use the contact page.',
    reload: 'Reload the page',
  },
} as const satisfies Record<Locale, ResumeRequestMessages>

import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

export type ProfessionalExperience = {
  id: string
  period: string
  company: string
  location: string
  role: string
  /** Optional recognition displayed before the one-line summary. */
  recognition?: string
  /** One or two sentences under the role in the home card. */
  context: string
  current?: boolean
}

/**
 * Canonical professional history, ordered from most recent to oldest.
 * The home dashboard shows the first two; the About page reads the journey
 * chapters instead. Company and location names are proper nouns and stay
 * identical in both locales.
 */
const professionalExperiences: Record<Locale, ProfessionalExperience[]> = {
  'fr-FR': [
    {
      id: 'safran-mesh-intrapreneur',
      period: 'depuis mars 2026',
      company: 'Mesh · Safran',
      location: 'Châteaufort',
      role: 'Chief Product Officer',
      recognition: 'Lauréat de la saison 7 de We Love Intrapreneurs',
      context:
        'Une plateforme souveraine de capteurs autonomes pour mieux voir le terrain et décider plus vite.\nEn charge de la stratégie, de la vision et du MVP.',
      current: true,
    },
    {
      id: 'safran-innovation-engineer',
      period: '2022 - 2026',
      company: 'Safran Data Systems',
      location: 'Les Ulis',
      role: 'Ingénieur Innovation',
      context:
        'Développement de systèmes de télémesure innovants pour les essais spatiaux et de défense.\nPolyvalent et autonome : code, business, prestations clients et marketing.',
    },
    {
      id: 'safran-innovation-intern-2022',
      period: 'mars - sept. 2022',
      company: 'Safran Data Systems',
      location: 'Les Ulis',
      role: 'Stagiaire Ingénieur Innovation',
      context: 'État de l’art et PoC de synchronisation de SDRs.',
    },
    {
      id: 'safran-innovation-intern-2021',
      period: 'mars - oct. 2021',
      company: 'Safran Data Systems',
      location: 'Les Ulis',
      role: 'Stagiaire Ingénieur Innovation, puis intérimaire',
      context:
        'PoC d’instrumentation du réseau électrique d’un avion bas-carbone.',
    },
    {
      id: 'town-hall-network-intern-2019',
      period: 'juillet 2019',
      company: 'Mairie (Yvelines)',
      location: 'Yvelines',
      role: 'Stagiaire Ingénieur Réseau',
      context: 'Infogérance du parc informatique du Pôle Culturel de la ville.',
    },
  ],
  'en-US': [
    {
      id: 'safran-mesh-intrapreneur',
      period: 'since March 2026',
      company: 'Mesh · Safran',
      location: 'Châteaufort',
      role: 'Chief Product Officer',
      recognition: 'Winner of season 7 of We Love Intrapreneurs',
      context:
        'A sovereign platform of autonomous sensors to see the ground better and decide faster.\nIn charge of strategy, vision and the MVP.',
      current: true,
    },
    {
      id: 'safran-innovation-engineer',
      period: '2022 - 2026',
      company: 'Safran Data Systems',
      location: 'Les Ulis',
      role: 'Innovation Engineer',
      context:
        'Developing innovative telemetry systems for space and defence testing.\nVersatile and autonomous: code, business, client services and marketing.',
    },
    {
      id: 'safran-innovation-intern-2022',
      period: 'March - Sept. 2022',
      company: 'Safran Data Systems',
      location: 'Les Ulis',
      role: 'Innovation Engineering Intern',
      context: 'State of the art and PoC for synchronising SDRs.',
    },
    {
      id: 'safran-innovation-intern-2021',
      period: 'March - Oct. 2021',
      company: 'Safran Data Systems',
      location: 'Les Ulis',
      role: 'Innovation Engineering Intern, then contractor',
      context:
        'PoC for instrumenting the electrical network of a low-carbon aircraft.',
    },
    {
      id: 'town-hall-network-intern-2019',
      period: 'July 2019',
      company: 'Mairie (Yvelines)',
      location: 'Yvelines',
      role: 'Network Engineering Intern',
      context: 'Managing the IT estate of the town’s cultural centre.',
    },
  ],
}

export function getProfessionalExperiences(
  locale: Locale = DEFAULT_LOCALE,
): ProfessionalExperience[] {
  return professionalExperiences[locale]
}

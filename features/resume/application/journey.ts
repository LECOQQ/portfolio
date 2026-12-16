import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

export type JourneyDotTone = 'live' | 'accent' | 'muted'

export type JourneyChapter = {
  id: string
  title: string
  period: string
  company: string
  role: string
  summary: string
  points: string[]
  dot: JourneyDotTone
  illustration?: { src: string; alt: string }
}

/**
 * Three-chapter narrative for the About page's journey section, editorial
 * rather than a literal restatement of the career history.
 */
const journeyChapters: Record<Locale, JourneyChapter[]> = {
  'fr-FR': [
    {
      id: 'mesh',
      title: 'Transformer une idée en activité',
      period: 'depuis 2026',
      company: 'Mesh · Safran',
      role: 'Chief Product Officer',
      summary:
        'Une plateforme souveraine de capteurs autonomes pour mieux voir le terrain et décider plus vite.',
      points: [
        'De la stratégie et du modèle économique aux premiers PoC et MVP',
        'Discovery auprès des forces armées, COMEX Safran et Eurosatory 2026',
      ],
      dot: 'live',
      illustration: {
        src: '/illustrations/about/mesh-node.webp',
        alt: 'Dessin au trait du nœud de capteurs Mesh',
      },
    },
    {
      id: 'safran-data-systems',
      title: 'Relier technologie, produit et marché',
      period: '2022 - 2026',
      company: 'Safran Data Systems',
      role: 'Ingénieur Innovation',
      summary:
        'J’ai conçu des solutions logicielles embarquées pour la télémesure, tout en explorant de nouvelles applications dans le New Space et le New Défense.',
      points: [
        'Logiciels, firmwares et démonstrateurs pour systèmes critiques',
        'Études de marché, prestations clients et nouveaux segments',
      ],
      dot: 'accent',
      illustration: {
        src: '/illustrations/about/xma.webp',
        alt: 'Dessin au trait du module d’acquisition XMA de Safran Data Systems',
      },
    },
    {
      id: 'beginnings',
      title: 'Apprendre par le prototype',
      period: '2021 - 2022',
      company: 'Safran Data Systems',
      role: 'Stagiaire Ingénieur Innovation',
      summary:
        'Premiers travaux sur l’instrumentation aéronautique et les architectures bas niveau appliqués à la radio logicielle.',
      points: [
        'Instrumentation d’un avion bas-carbone',
        'Synchronisation matérielle de radios logicielles',
      ],
      dot: 'muted',
    },
  ],
  'en-US': [
    {
      id: 'mesh',
      title: 'Turning an idea into a business',
      period: 'since 2026',
      company: 'Mesh · Safran',
      role: 'Chief Product Officer',
      summary:
        'A sovereign platform of autonomous sensors to see the ground better and decide faster.',
      points: [
        'From strategy and business model to the first PoCs and MVP',
        'Discovery with the armed forces, Safran executive committees and Eurosatory 2026',
      ],
      dot: 'live',
      illustration: {
        src: '/illustrations/about/mesh-node.webp',
        alt: 'Line drawing of the Mesh sensor node',
      },
    },
    {
      id: 'safran-data-systems',
      title: 'Connecting technology, product and market',
      period: '2022 - 2026',
      company: 'Safran Data Systems',
      role: 'Innovation Engineer',
      summary:
        'I designed embedded software for telemetry while exploring new applications across New Space and New Defense.',
      points: [
        'Software, firmware and demonstrators for critical systems',
        'Market studies, client services and new segments',
      ],
      dot: 'accent',
      illustration: {
        src: '/illustrations/about/xma.webp',
        alt: 'Line drawing of the Safran Data Systems XMA acquisition unit',
      },
    },
    {
      id: 'beginnings',
      title: 'Learning through the prototype',
      period: '2021 - 2022',
      company: 'Safran Data Systems',
      role: 'Innovation Engineering Intern',
      summary:
        'First work on aeronautical instrumentation and low-level architectures applied to software-defined radio.',
      points: [
        'Instrumenting a low-carbon aircraft',
        'Hardware synchronisation of software-defined radios',
      ],
      dot: 'muted',
    },
  ],
}

export function getJourneyChapters(
  locale: Locale = DEFAULT_LOCALE,
): JourneyChapter[] {
  return journeyChapters[locale]
}

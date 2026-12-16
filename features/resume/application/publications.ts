export type Publication = {
  id: string
  year: number
  title: string
  conference: string
  conferenceAbbr: string
  resource?: {
    kind: 'article' | 'abstract'
    url: string
  }
  /** The paper as presented, served by the site. */
  pdf?: string
}

/**
 * Peer-reviewed publications, ordered from most recent to oldest.
 */
export const publications: Publication[] = [
  {
    id: 'ettc-2025-llm-autocoding',
    year: 2025,
    title:
      'Facilitating Advanced Real-Time Data Processing Through Auto-Coding: An Application of Large Language Models for Intelligent Flight Test Instrumentation',
    conference: 'European Test and Telemetry Conference',
    conferenceAbbr: 'ETTC',
    resource: {
      kind: 'abstract',
      url: 'https://conference-ettc.org/ettc-2025/program/abstracts/',
    },
    pdf: 'https://quentinlecoq.fr/papers/ettc-2025-llm-autocoding.pdf',
  },
  {
    id: 'ettc-2023-onboard-processing',
    year: 2023,
    title:
      'On-Board Processing: A Decade of Experience Opening to New Applications',
    conference: 'European Test and Telemetry Conference',
    conferenceAbbr: 'ETTC',
    resource: {
      kind: 'abstract',
      url: 'https://conference-ettc.org/ettc-2023/program/abstracts/',
    },
    pdf: 'https://quentinlecoq.fr/papers/ettc-2023-onboard-processing.pdf',
  },
  {
    id: 'itc-2023-cots-das',
    year: 2023,
    title:
      'How to Reconcile COTS Components and Tailored Future-Proof Data Acquisition System in Flight Test Instrumentation?',
    conference: 'International Telemetry Conference',
    conferenceAbbr: 'ITC',
    resource: {
      kind: 'article',
      url: 'https://repository.arizona.edu/server/api/core/bitstreams/bc861544-499f-4379-828b-6573e02a5bb1/content',
    },
    pdf: 'https://quentinlecoq.fr/papers/itc-2023-cots-das.pdf',
  },
  {
    id: 'ettc-2021-low-carbon-aircraft',
    year: 2021,
    title: 'Low-Carbon Aircraft: Impacts on Instrumentation Needs',
    conference: 'European Test and Telemetry Conference',
    conferenceAbbr: 'ETTC',
    pdf: 'https://quentinlecoq.fr/papers/ettc-2021-low-carbon-aircraft.pdf',
  },
]

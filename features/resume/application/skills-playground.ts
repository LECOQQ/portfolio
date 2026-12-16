import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

export type SkillsPlaygroundIcon = 'compass' | 'code' | 'cpu' | 'server'

export type SkillsPlaygroundCategory = {
  id: string
  icon: SkillsPlaygroundIcon
  title: string
  description: string
  groups: {
    label: string
    items: string[]
  }[]
}

export type SkillsPlayground = {
  eyebrow: string
  title: string
  description: string
  categories: SkillsPlaygroundCategory[]
}

/**
 * Editorial skill categories of the About page, grouped by domain.
 */
const skillsPlayground: Record<Locale, SkillsPlayground> = {
  'fr-FR': {
    eyebrow: 'compétences',
    title: 'Ce que je sais faire',
    description: 'Quatre terrains, de la stratégie produit jusqu’au silicium.',
    categories: [
      {
        id: 'product',
        icon: 'compass',
        title: 'Produit & Stratégie',
        description:
          'Donner une direction au produit et aligner valeur, marché et parties prenantes.',
        groups: [
          {
            label: 'Produit',
            items: [
              'Vision produit',
              'Proposition de valeur',
              'Product discovery',
            ],
          },
          {
            label: 'Marché',
            items: ['Modèle économique', 'Go-to-market', 'Pitch exécutif'],
          },
          {
            label: 'Innovation',
            items: ['Propriété intellectuelle', 'Make-or-buy'],
          },
        ],
      },
      {
        id: 'software',
        icon: 'code',
        title: 'Software',
        description: 'Workflows modernes : agentique, CI/CD et automatisation.',
        groups: [
          { label: 'Langages', items: ['Python', 'TypeScript'] },
          {
            label: 'Frameworks',
            items: ['FastAPI', 'Next.js', 'React', 'Tailwind'],
          },
          { label: 'Outils', items: ['Git', 'CI/CD', 'Bash'] },
          {
            label: 'Agentique',
            items: ['Claude Code', 'Codex', 'Orchestration d’agents'],
          },
        ],
      },
      {
        id: 'embedded',
        icon: 'cpu',
        title: 'Systèmes embarqués',
        description:
          'Rester proche du signal, du temps réel et des contraintes physiques.',
        groups: [
          { label: 'Bas niveau', items: ['C', 'VHDL', 'FPGA', 'Drivers'] },
          {
            label: 'Systèmes',
            items: ['Temps réel', 'Réseau', 'Télémesure'],
          },
        ],
      },
      {
        id: 'infrastructure',
        icon: 'server',
        title: 'Infrastructure & Prototypage',
        description:
          'Du POC à l’infrastructure qui le fait tourner pour de vrai.',
        groups: [
          { label: 'Homelab', items: ['Proxmox', 'Docker', 'Linux', 'Nginx'] },
          { label: 'Fabrication', items: ['CAO', '3D Printing', 'CNC'] },
        ],
      },
    ],
  },
  'en-US': {
    eyebrow: 'skills',
    title: 'What I can do',
    description: 'Four fields, from product strategy down to silicon.',
    categories: [
      {
        id: 'product',
        icon: 'compass',
        title: 'Product & Strategy',
        description:
          'Giving the product a direction and aligning value, market and stakeholders.',
        groups: [
          {
            label: 'Product',
            items: ['Product vision', 'Value proposition', 'Product discovery'],
          },
          {
            label: 'Market',
            items: ['Business model', 'Go-to-market', 'Executive pitching'],
          },
          {
            label: 'Innovation',
            items: ['Intellectual property', 'Make-or-buy'],
          },
        ],
      },
      {
        id: 'software',
        icon: 'code',
        title: 'Software',
        description: 'Modern workflows: agentic AI, CI/CD and automation.',
        groups: [
          { label: 'Languages', items: ['Python', 'TypeScript'] },
          {
            label: 'Frameworks',
            items: ['FastAPI', 'Next.js', 'React', 'Tailwind'],
          },
          { label: 'Tools', items: ['Git', 'CI/CD', 'Bash'] },
          {
            label: 'Agentic AI',
            items: ['Claude Code', 'Codex', 'Agent orchestration'],
          },
        ],
      },
      {
        id: 'embedded',
        icon: 'cpu',
        title: 'Embedded systems',
        description:
          'Staying close to the signal, to real time and to physical constraints.',
        groups: [
          { label: 'Low level', items: ['C', 'VHDL', 'FPGA', 'Drivers'] },
          {
            label: 'Systems',
            items: ['Real time', 'Networking', 'Telemetry'],
          },
        ],
      },
      {
        id: 'infrastructure',
        icon: 'server',
        title: 'Infrastructure & Prototyping',
        description:
          'From the PoC to the infrastructure that runs it for real.',
        groups: [
          { label: 'Homelab', items: ['Proxmox', 'Docker', 'Linux', 'Nginx'] },
          { label: 'Fabrication', items: ['CAD', '3D printing', 'CNC'] },
        ],
      },
    ],
  },
}

export function getSkillsPlayground(
  locale: Locale = DEFAULT_LOCALE,
): SkillsPlayground {
  return skillsPlayground[locale]
}

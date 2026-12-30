import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * One editorial MDX component as the catalogue shows it: the sample file is
 * both what the catalogue renders and the MDX it offers to copy, so the
 * snippet always compiles and always matches the rendering.
 */
export type EditorialSample = {
  /** Basename of the sample in EDITORIAL_SAMPLES_DIRECTORY. */
  id: string
  title: string
  note: string
  /** The component the sample shows. */
  source: string
  mdx: string
}

export const EDITORIAL_SAMPLES_DIRECTORY =
  'features/dev-tools/editorial-samples'

const SAMPLES: Omit<EditorialSample, 'mdx'>[] = [
  {
    id: 'key-takeaways',
    title: 'Points clés',
    note: 'Une conclusion ou un argument à retenir, pas une citation.',
    source: 'components/mdx/key-takeaways.tsx',
  },
  {
    id: 'key-figure',
    title: 'Chiffre clé',
    note: 'Un nombre et sa légende ; unit est facultatif. Le nombre s’écrit comme il se lit : « 2 % », « 1,8 M ».',
    source: 'components/mdx/key-figure.tsx',
  },
  {
    id: 'quote',
    title: 'Citation',
    note: 'Une citation sourcée : son auteur et, au besoin, l’œuvre (source), dessous.',
    source: 'components/mdx/quote.tsx',
  },
  {
    id: 'blockquote',
    title: 'Encadré',
    note: 'Markdown natif (>) : un extrait sans auteur ou une remarque.',
    source: 'components/mdx/blockquote.tsx',
  },
  {
    id: 'callouts',
    title: 'Encarts Note et Attention',
    note: 'Markdown pur, syntaxe des alertes de GitHub : > [!NOTE] ou > [!WARNING] en première ligne de l’encadré.',
    source: 'components/mdx/callout.tsx',
  },
  {
    id: 'footnotes',
    title: 'Notes de bas de page',
    note: 'Markdown pur : l’appel [^nom] dans le texte, la note [^nom]: n’importe où dans le fichier. Les notes s’affichent en fin d’article, numérotées dans l’ordre des appels.',
    source: 'components/mdx/footnotes.tsx',
  },
  {
    id: 'terminal',
    title: 'Terminal',
    note: 'Une commande et sa sortie. Une sortie sur plusieurs lignes s’écrit entre accents graves.',
    source: 'components/mdx/terminal.tsx',
  },
  {
    id: 'details',
    title: 'Détails repliables',
    note: 'HTML natif <details> et <summary>, une ligne vide autour du Markdown qu’il contient : un journal, une configuration, une digression.',
    source: 'app/globals.css',
  },
  {
    id: 'editorial-image',
    title: 'Image éditoriale',
    note: 'width et height sont les dimensions réelles du fichier.',
    source: 'components/mdx/editorial-image.tsx',
  },
  {
    id: 'screen-figure',
    title: 'Capture d’application',
    note: 'Plus large que le texte, pour que celui de l’écran se lise. width et height sont les dimensions réelles du fichier.',
    source: 'components/mdx/screen-figure.tsx',
  },
  {
    id: 'selection-field',
    title: 'Sélection à l’échelle',
    note: 'Un point par élément, ceux qui sont choisis allumés : le nombre se voit au lieu de se lire.',
    source: 'components/mdx/selection-field.tsx',
  },
  {
    id: 'tracker-wires',
    title: 'Torrents et trackers',
    note: 'Deux ou trois situations côte à côte. old et next valent live, cut ou none ; command écrit le titre comme une commande.',
    source: 'components/mdx/tracker-wires.tsx',
  },
]

export function readEditorialSamples(): EditorialSample[] {
  return SAMPLES.map((sample) => ({
    ...sample,
    mdx: readFileSync(
      join(process.cwd(), EDITORIAL_SAMPLES_DIRECTORY, `${sample.id}.mdx`),
      'utf8',
    ).trim(),
  }))
}

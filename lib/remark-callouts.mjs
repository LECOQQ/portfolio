// A GitHub alert, `> [!NOTE]` or `> [!WARNING]` on the first line of a
// blockquote, becomes a callout: the marker goes, and the blockquote carries
// data-callout for components/mdx/blockquote.tsx. Other blockquotes, and the
// alert kinds this site does not draw (TIP, IMPORTANT, CAUTION), stay as is.
// Plain JavaScript without imports: the Turbopack MDX loader imports it by
// its path, outside the bundler (mdx.config.ts).

export const CALLOUT_KINDS = ['note', 'warning']

const CALLOUT_MARKER = new RegExp(
  `^\\[!(${CALLOUT_KINDS.join('|')})\\][ \\t]*(?:\\r?\\n|$)`,
  'i',
)

/**
 * @param {{ type: string, children?: unknown[] }} node
 * @param {(node: any) => void} callback
 */
function visit(node, callback) {
  callback(node)
  for (const child of node.children ?? []) {
    visit(
      /** @type {{ type: string, children?: unknown[] }} */ (child),
      callback,
    )
  }
}

/** @param {any} blockquote */
function markCallout(blockquote) {
  const paragraph = blockquote.children[0]
  if (paragraph?.type !== 'paragraph') return
  const text = paragraph.children[0]
  if (text?.type !== 'text') return
  const match = CALLOUT_MARKER.exec(text.value)
  if (!match) return

  text.value = text.value.slice(match[0].length)
  if (text.value === '') paragraph.children.shift()
  if (paragraph.children.length === 0) blockquote.children.shift()
  blockquote.data = {
    ...blockquote.data,
    hProperties: {
      ...blockquote.data?.hProperties,
      dataCallout: match[1].toLowerCase(),
    },
  }
}

export default function remarkCallouts() {
  /** @param {{ type: string, children?: unknown[] }} tree */
  return (tree) => {
    visit(tree, (node) => {
      if (node.type === 'blockquote') markCallout(node)
    })
  }
}

import { Fragment, type ReactElement, type ReactNode } from 'react'

// Next.js refuses `react-dom/server` in the server layer, where the feed
// routes live. A feed entry is plain HTML with no hooks, context or hydration,
// so the React elements of an article are written out here instead.

const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
])
const ATTRIBUTE_NAMES: Record<string, string> = {
  className: 'class',
  htmlFor: 'for',
  srcSet: 'srcset',
}
/** Attributes that hold one address; `srcset` holds a list of them. */
const ADDRESS_ATTRIBUTES = new Set(['href', 'src', 'poster'])

function escapeText(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function escapeAttribute(value: string): string {
  return escapeText(value).replaceAll('"', '&quot;')
}

function toAbsolute(address: string, baseUrl: string): string {
  try {
    return new URL(address, baseUrl).toString()
  } catch {
    throw new Error(`Invalid address "${address}".`)
  }
}

/** `srcset`: addresses, each with an optional descriptor (`2x`, `480w`). */
function toAbsoluteList(value: string, baseUrl: string): string {
  return value
    .split(',')
    .map((candidate) => {
      const [address = '', ...descriptor] = candidate.trim().split(/\s+/)
      return [toAbsolute(address, baseUrl), ...descriptor].join(' ')
    })
    .join(', ')
}

/** A React `style` object as the text of a `style` attribute. */
function toCss(style: object): string {
  return Object.entries(style)
    .map(([property, value]) => {
      if (typeof value !== 'string' && typeof value !== 'number') {
        throw new Error(`Cannot write the style "${property}" as CSS.`)
      }
      return `${property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}:${value}`
    })
    .join(';')
}

function writeAttributes(
  props: Record<string, unknown>,
  baseUrl: string | undefined,
): string {
  return Object.entries(props)
    .filter(
      ([name, value]) =>
        name !== 'children' &&
        value !== undefined &&
        value !== null &&
        value !== false,
    )
    .map(([name, value]) => {
      const attribute = ATTRIBUTE_NAMES[name] ?? name

      if (value === true) return ` ${attribute}=""`

      let text: string
      if (name === 'style' && typeof value === 'object' && value !== null) {
        text = toCss(value)
      } else if (typeof value === 'string' || typeof value === 'number') {
        text = String(value)
      } else {
        throw new Error(`Cannot write the attribute "${name}" as HTML.`)
      }

      if (baseUrl !== undefined) {
        const lowerCased = attribute.toLowerCase()
        if (ADDRESS_ATTRIBUTES.has(lowerCased)) {
          text = toAbsolute(text, baseUrl)
        } else if (lowerCased === 'srcset') {
          text = toAbsoluteList(text, baseUrl)
        }
      }

      return ` ${attribute}="${escapeAttribute(text)}"`
    })
    .join('')
}

/**
 * The HTML of a React node made of elements, components and text. With a
 * `baseUrl`, every address (`href`, `src`, `poster`, `srcset`) is made absolute
 * against it.
 */
export function toHtml(node: ReactNode, baseUrl?: string): string {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return ''
  }
  if (typeof node === 'string' || typeof node === 'number') {
    return escapeText(String(node))
  }
  if (Array.isArray(node)) {
    return node.map((child) => toHtml(child, baseUrl)).join('')
  }

  const { type, props } = node as ReactElement<
    Record<string, unknown> & { children?: ReactNode }
  >

  if (type === Fragment) return toHtml(props.children, baseUrl)
  if (typeof type === 'function') {
    return toHtml((type as (_props: typeof props) => ReactNode)(props), baseUrl)
  }

  const tag = String(type)
  const open = `<${tag}${writeAttributes(props, baseUrl)}>`

  return VOID_ELEMENTS.has(tag)
    ? open
    : `${open}${toHtml(props.children, baseUrl)}</${tag}>`
}

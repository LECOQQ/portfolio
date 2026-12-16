type JsonLdProps = {
  data: unknown
}

/**
 * Renders a schema.org graph as `application/ld+json`. `<` is escaped so a
 * value containing markup can never close the script element early.
 */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, '\\u003c'),
      }}
    />
  )
}
